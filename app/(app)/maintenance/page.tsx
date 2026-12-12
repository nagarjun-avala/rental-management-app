"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRightIcon, ReceiptIcon, ShieldCheckIcon, WrenchIcon } from "lucide-react";
import {
  formatINR,
  maintenanceLabel,
  TICKET_CATEGORIES,
  TICKET_SLA,
  TICKET_URGENCIES,
  type ExpenseDTO,
  type LeaseDTO,
  type TicketDTO,
  type TicketUrgency,
} from "@/contracts";
import { Callout, Empty, ErrorText, Field, Loading, Page, PageTitle, Panel, PanelTitle, Stat, PageLoading } from "@/components/common";
import { StatValueSkeleton } from "@/components/loading";
import { FormSelect } from "@/components/form-select";
import { DisputeLink, DisputeStatusPill, EscalateButton, ExpenseStatusPill, isOpenTicket, SlaLine, TicketStatusPill, UrgencyPill } from "@/components/maintenance";
import { fmtDate } from "@/components/billing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { IMAGE_TYPES, pct, putFile, toPaise, useCredit, useDisputes, useExpenses, useTickets } from "@/lib/maintenance";

const BILL_TYPES = [...IMAGE_TYPES, "application/pdf"];
const ackHours = (u: TicketUrgency, l: LeaseDTO) => (u === "URGENT" ? l.ackHoursUrgent : u === "NORMAL" ? l.ackHoursNormal : TICKET_SLA[u].ackHours);

function RaiseTicket({ lease }: { lease: LeaseDTO }) {
  const qc = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const [urgency, setUrgency] = useState<TicketUrgency>("NORMAL");
  const [files, setFiles] = useState<File[]>([]);
  const [done, setDone] = useState<TicketDTO | null>(null);
  const raise = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const t = await api<TicketDTO>("/tickets", { method: "POST", json: body });
      for (const f of files) {
        const r = await api<{ photoId: string; upload: { url: string; method: string; headers: Record<string, string> } }>(`/tickets/${t.id}/photos/upload-url`, { method: "POST", json: { contentType: f.type, sizeBytes: f.size } });
        await putFile(r.upload, f);
        await api(`/tickets/${t.id}/photos/${r.photoId}/confirm`, { method: "POST" });
      }
      return t;
    },
    onSuccess: (t) => {
      setDone(t);
      setFiles([]);
      form.current?.reset();
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    raise.mutate({ leaseId: lease.id, category: f.get("category"), urgency, title: f.get("title"), description: f.get("description") ?? "" });
  }
  return (
    <Panel className="flex-[1_1_480px]">
      <PanelTitle sub="The owner fixes it and pays for it.">Raise a ticket</PanelTitle>
      <form ref={form} onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-3">
          <Field label="What needs fixing" className="flex-[2_1_220px]"><Input name="title" required minLength={3} maxLength={120} placeholder="e.g. Kitchen tap leaking" /></Field>
          <Field label="Type" className="flex-[1_1_160px]"><FormSelect name="category" defaultValue="PLUMBING" options={TICKET_CATEGORIES.map((c) => ({ value: c, label: maintenanceLabel(c) }))} /></Field>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-foreground/85">How urgent is it</legend>
          <RadioGroup value={urgency} onValueChange={(v) => setUrgency(v as TicketUrgency)} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-2.5">
            {TICKET_URGENCIES.map((u) => (
              <Label key={u} className="flex min-h-11 items-start gap-2.5 rounded-[10px] border px-3.5 py-3 font-normal has-[[data-state=checked]]:border-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent has-[[data-state=checked]]:text-accent-foreground">
                <RadioGroupItem value={u} className="mt-0.5 size-[18px]" />
                <span className="flex flex-col gap-0.5"><b className="text-[15px] font-semibold">{maintenanceLabel(u)}</b><span className="text-xs opacity-80">Reply within {ackHours(u, lease)} h · {TICKET_SLA[u].examples}</span></span>
              </Label>
            ))}
          </RadioGroup>
        </fieldset>
        <Field label="Describe the problem"><Textarea name="description" rows={3} maxLength={2000} placeholder="Where it is, since when, anything you've tried" /></Field>
        <label className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-dashed p-3.5 text-sm text-muted-foreground hover:bg-muted">
          <span className="rounded-lg border bg-background px-3 py-2 font-semibold text-foreground">Add photos</span>
          {files.length ? `${files.length} photo${files.length > 1 ? "s" : ""} selected` : "Photos help the owner send the right person (up to 6)."}
          <input type="file" accept={IMAGE_TYPES.join(",")} multiple hidden onChange={(e) => setFiles(Array.from(e.target.files ?? []).filter((f) => IMAGE_TYPES.includes(f.type)).slice(0, 6))} />
        </label>
        <ErrorText error={raise.error} />
        {done && <Callout>Sent {done.number}. <Link className="font-semibold underline" href={`/maintenance/${done.id}`}>Open the ticket</Link></Callout>}
        <div><Button size="lg" type="submit" disabled={raise.isPending}>{raise.isPending ? "Sending…" : "Send ticket to owner"}</Button></div>
      </form>
    </Panel>
  );
}

function LogRepair({ lease, tickets, capPct }: { lease: LeaseDTO; tickets: TicketDTO[]; capPct: string }) {
  const qc = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const [bill, setBill] = useState<File | null>(null);
  const [done, setDone] = useState<ExpenseDTO | null>(null);
  const send = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      if (!bill) throw new Error("Add a photo or PDF of the bill");
      if (!BILL_TYPES.includes(bill.type)) throw new Error("The bill must be a JPEG, PNG, WebP or PDF");
      const up = await api<{ key: string; upload: { url: string; method: string; headers: Record<string, string> } }>("/expenses/bill-upload-url", { method: "POST", json: { leaseId: lease.id, contentType: bill.type, sizeBytes: bill.size } });
      await putFile(up.upload, bill);
      return api<ExpenseDTO>("/expenses", { method: "POST", json: { ...body, billKey: up.key } });
    },
    onSuccess: (x) => {
      setDone(x);
      setBill(null);
      form.current?.reset();
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["credit"] });
    },
  });
  const [today] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10));
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const amountPaise = toPaise(f.get("amount"));
    send.mutate({
      leaseId: lease.id,
      description: f.get("description"),
      vendorName: f.get("vendorName") ?? "",
      paidOn: f.get("paidOn"),
      amountPaise,
      ...(f.get("ticketId") ? { ticketId: f.get("ticketId") } : {}),
    });
  }
  return (
    <Panel className="flex-[1_1_480px]">
      <PanelTitle sub="The owner approves the bill, then the amount comes off your next rent.">Log a repair you paid for</PanelTitle>
      <form ref={form} onSubmit={submit} className="flex flex-col gap-4">
        <Field label="What was repaired"><Input name="description" required minLength={3} maxLength={300} placeholder="e.g. Bathroom door lock replaced" /></Field>
        <div className="flex flex-wrap gap-3">
          <Field label="Amount you paid (₹)" className="flex-[1_1_150px]"><Input name="amount" required inputMode="decimal" pattern="[0-9,]+(\.[0-9]{1,2})?" placeholder="1,200" /></Field>
          <Field label="Date paid" className="flex-[1_1_150px]"><Input name="paidOn" type="date" required max={today} defaultValue={today} /></Field>
        </div>
        <div className="flex flex-wrap gap-3">
          <Field label="Who did the work" className="flex-[1_1_200px]"><Input name="vendorName" maxLength={120} placeholder="Shop or person" /></Field>
          <Field label="Linked ticket (optional)" className="flex-[1_1_200px]">
            <FormSelect name="ticketId" defaultValue="" options={[{ value: "", label: "No ticket" }, ...tickets.slice(0, 30).map((t) => ({ value: t.id, label: `${t.number} ${t.title}` }))]} />
          </Field>
        </div>
        <label className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-dashed p-3.5 text-sm text-muted-foreground hover:bg-muted">
          <span className="rounded-lg border bg-background px-3 py-2 font-semibold text-foreground">Upload bill</span>
          {bill ? bill.name : "A photo or PDF of the bill is required."}
          <input type="file" accept={BILL_TYPES.join(",")} hidden onChange={(e) => setBill(e.target.files?.[0] ?? null)} />
        </label>
        <Callout tone="muted">Your owner has 7 days to answer; if they don&apos;t, it&apos;s approved automatically. Each rent invoice can be reduced by up to {capPct} of a month&apos;s rent; anything above that carries to the next invoices, and whatever is left at move-out comes back with your deposit.</Callout>
        <ErrorText error={send.error} />
        {done && <Callout>Sent {done.number} for {formatINR(done.amountPaise)}. Your owner has been notified.</Callout>}
        <div><Button size="lg" type="submit" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send bill for approval"}</Button></div>
      </form>
    </Panel>
  );
}

function TicketList({ items }: { items: TicketDTO[] }) {
  if (!items.length) return <Empty>No tickets yet. Raise one above when something needs fixing.</Empty>;
  return (
    <div className="flex flex-col">
      {items.map((t) => (
        <Link key={t.id} href={`/maintenance/${t.id}`} className="group flex items-center justify-between gap-4 border-t border-line-soft py-3.5 first:border-t-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><span className="font-semibold group-hover:text-accent-foreground">{t.title}</span><UrgencyPill u={t.urgency} /></div>
            <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground"><span>{t.number} · {maintenanceLabel(t.category)} · raised {fmtDate(t.createdAt)}</span><SlaLine t={t} /></div>
          </div>
          <div className="flex items-center gap-2"><TicketStatusPill s={t.status} /><ChevronRightIcon className="size-4 text-muted-foreground" /></div>
        </Link>
      ))}
    </div>
  );
}

function ExpenseList({ items }: { items: ExpenseDTO[] }) {
  const qc = useQueryClient();
  const withdraw = useMutation({ mutationFn: (id: string) => api(`/expenses/${id}/withdraw`, { method: "POST" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }) });
  if (!items.length) return <Empty>No repair bills yet.</Empty>;
  return (
    <div className="flex flex-col">
      {items.map((e) => (
        <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3.5 first:border-t-0">
          <div className="min-w-0">
            <div className="font-semibold">{e.description}</div>
            <div className="text-sm text-muted-foreground">
              {e.number} · paid {fmtDate(e.paidOn)}{e.vendorName && ` to ${e.vendorName}`} · <a href={e.billUrl} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">bill</a>
            </div>
            {e.status === "PENDING" && <div className="text-[13px] text-muted-foreground">Owner to answer by {fmtDate(e.reviewDueAt)}, otherwise it&apos;s approved automatically.</div>}
            {e.reviewNote && e.status !== "PENDING" && <div className="text-[13px] text-muted-foreground">Owner: “{e.reviewNote}”</div>}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-right">
              <div className="tabular font-semibold">{formatINR(e.amountPaise)}</div>
              {(e.status === "APPROVED" || e.status === "PARTLY_APPROVED") && <div className="text-xs text-muted-foreground">{formatINR(e.approvedPaise)} credited{e.autoApproved ? " (auto)" : ""}</div>}
            </div>
            <ExpenseStatusPill s={e.status} />
            {e.status === "PENDING" && <Button size="sm" variant="ghost" disabled={withdraw.isPending} onClick={() => withdraw.mutate(e.id)}>Withdraw</Button>}
            {(e.status === "PARTLY_APPROVED" || e.status === "REJECTED") && !e.disputeId && <EscalateButton kind="REPAIR_EXPENSE" subjectId={e.id}>Ask HomeLedger</EscalateButton>}
            {e.disputeId && <DisputeLink id={e.disputeId} />}
          </div>
        </div>
      ))}
    </div>
  );
}

function Maintenance() {
  const leases = useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases") });
  const home = leases.data?.items.find((l) => l.status === "ACTIVE" || l.status === "NOTICE");
  const tickets = useTickets();
  const expenses = useExpenses();
  const credit = useCredit(home?.id);
  const disputes = useDisputes();
  if (leases.isLoading) return <PageLoading />;
  const all = tickets.data?.items ?? [];
  const open = all.filter(isOpenTicket);
  const c = credit.data;
  return (
    <Page>
      <PageTitle eyebrow="Maintenance" title="Maintenance" sub="Ask the owner to fix something, or record a repair you already paid for." />
      {!home ? (
        <Empty>Tickets and repair bills open once you have an active lease.</Empty>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-5">
            <Stat icon={<WrenchIcon />} label="Open tickets" value={tickets.data ? open.length : tickets.isLoading ? <StatValueSkeleton /> : "–"} sub={open.some((t) => t.ackBreached || t.resolveBreached) ? "Some are past the owner's response time" : "With your owner"} tone={open.some((t) => t.ackBreached) ? "bad" : undefined} />
            <Stat icon={<ReceiptIcon />} label="Repair credit left" value={c ? formatINR(c.remainingPaise) : credit.isLoading ? <StatValueSkeleton /> : "–"} sub={c?.pendingClaimsPaise ? `${formatINR(c.pendingClaimsPaise)} waiting for approval` : "Approved, not yet used"} />
            <Stat tone="hl" label="Next rent reduced by" value={c ? formatINR(c.nextInvoiceCreditPaise) : credit.isLoading ? <StatValueSkeleton /> : "–"} sub={c ? `Up to ${formatINR(c.capPaise)} (${pct(c.capBps)}) per invoice` : ""} />
          </div>
          <div className="flex flex-wrap items-stretch gap-6">
            <RaiseTicket lease={home} />
            <LogRepair lease={home} tickets={all} capPct={c ? pct(c.capBps) : "30%"} />
          </div>
        </>
      )}
      <Panel>
        <PanelTitle sub="Newest first">Your tickets</PanelTitle>
        {tickets.isLoading ? <Loading /> : <TicketList items={all} />}
      </Panel>
      <Panel>
        <PanelTitle sub="Repairs you paid for and sent to the owner">Repair bills</PanelTitle>
        {expenses.isLoading ? <Loading /> : <ExpenseList items={expenses.data?.items ?? []} />}
      </Panel>
      {!!disputes.data?.items.length && (
        <Panel>
          <PanelTitle sub="Decided by HomeLedger">Disputes</PanelTitle>
          {disputes.data.items.map((d) => (
            <Link key={d.id} href={`/disputes/${d.id}`} className="flex items-center justify-between gap-3 border-t border-line-soft py-3 first:border-t-0">
              <div className="min-w-0"><div className="font-semibold">{d.subjectLabel}</div><div className="text-sm text-muted-foreground">{d.number} · {maintenanceLabel(d.kind)} · opened {fmtDate(d.createdAt)}</div></div>
              <div className="flex items-center gap-2"><ShieldCheckIcon className="size-4 text-muted-foreground" /><DisputeStatusPill s={d.status} /></div>
            </Link>
          ))}
        </Panel>
      )}
      <ErrorText error={tickets.error ?? expenses.error} />
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Page_() {
  return (
    <RequireAuth>
      <Maintenance />
    </RequireAuth>
  );
}
