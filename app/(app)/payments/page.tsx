"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { billingLabel, formatINR, lateFeeCapText, type InvoiceDTO, type InvoiceListDTO, type LeaseStatementDTO, type UtilityChargeListDTO } from "@/contracts";
import { Callout, Empty, Loading, Page, PageTitle, Panel, PanelTitle, Pill, Row, toneFor } from "@/components/common";
import { fmtDate, fmtShort, InvoiceBreakdown, InvoicePill, OfflinePaymentForm, PayByUpiButton, PayOnlineButton, periodLabel, StatementTable } from "@/components/billing";
import { ReceiptsPanel } from "@/components/trust";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLeases } from "@/lib/leases";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

/** Real numbers for this calendar year, from the invoices on this lease. */
function YearPanel({ all, next }: { all: InvoiceDTO[]; next?: InvoiceDTO }) {
  const year = new Date().getFullYear();
  const paid = all.filter((i) => i.status === "PAID" && i.kind === "RENT" && i.paidAt && new Date(i.paidAt).getFullYear() === year);
  const onTime = paid.filter((i) => i.paidOnTime).length;
  const thisYear = all.filter((i) => i.paidAt && new Date(i.paidAt).getFullYear() === year);
  const pct = paid.length ? Math.round((onTime / paid.length) * 100) : 0;
  return (
    <Panel>
      <PanelTitle>This year</PanelTitle>
      <div className="flex flex-wrap items-center gap-7">
        <div className="relative grid size-[150px] shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--primary) ${pct}%, var(--muted) 0)` }} role="img" aria-label={`${onTime} of ${paid.length} rent payments on time`}>
          <div className="absolute inset-4 rounded-full bg-card" />
          <div className="relative text-center">
            <b className="tabular block text-[28px] font-bold leading-none">{onTime}/{paid.length}</b>
            <span className="text-[13px] text-muted-foreground">on time</span>
          </div>
        </div>
        <div className="min-w-[220px] flex-1">
          <Row k={`Paid in ${year}`} v={formatINR(thisYear.reduce((s, i) => s + i.paidPaise, 0))} />
          <Row k="Late fees" v={formatINR(all.reduce((s, i) => s + i.lateFeePaise, 0))} />
          <Row k="Repair credits" v={formatINR(all.reduce((s, i) => s + i.creditPaise, 0))} />
          {all.some((i) => i.utilitiesPaise > 0) && <Row k="Utility bills" v={formatINR(all.filter((i) => i.status !== "VOID").reduce((s, i) => s + i.utilitiesPaise, 0))} />}
          <Row k="Next due" v={next ? fmtDate(next.dueDate) : "—"} />
        </div>
      </div>
    </Panel>
  );
}

function Payments() {
  const leases = useLeases();
  const home = leases.data?.items.find((l) => l.status === "ACTIVE" || l.status === "NOTICE") ?? leases.data?.items.find((l) => l.status === "ENDED");
  const invoices = useQuery({
    // All of the tenant's invoices: a renewal and the lease before it can both have something to pay.
    queryKey: ["invoices", "mine"],
    queryFn: () => api<InvoiceListDTO>("/invoices?pageSize=100"),
    enabled: !!home,
  });
  const statement = useQuery({ queryKey: ["statement", home?.id], queryFn: () => api<LeaseStatementDTO>(`/leases/${home!.id}/statement`), enabled: !!home });
  // Utility bills the owner added for the next rent invoice (not on an invoice yet).
  const bills = useQuery({ queryKey: ["utility-charges", home?.id], queryFn: () => api<UtilityChargeListDTO>(`/utility-charges?leaseId=${home!.id}`), enabled: !!home && home.status !== "ENDED" });
  const waiting = (bills.data?.items ?? []).filter((b) => !b.invoiceId);
  const [pick, setPick] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  if (leases.isLoading) return <Page narrow><Loading /></Page>;
  if (!home) {
    return (
      <Page narrow>
        <PageTitle title="Rent and payments" />
        <Empty>Invoices appear here once you accept a lease.</Empty>
      </Page>
    );
  }
  const all = invoices.data?.items ?? [];
  // Oldest unpaid first: that's what to pay next.
  const open = all.filter((i) => i.status === "ISSUED" || i.status === "PARTLY_PAID").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const current: InvoiceDTO | undefined = open.find((i) => i.id === pick) ?? open[0];
  const owed = open.reduce((s, i) => s + i.outstandingPaise, 0);

  return (
    <Page>
      <PageTitle
        eyebrow="Payments"
        title="Rent and payments"
        sub={`${home.property.title} · Owner ${home.owner.name} · Rent due on day ${home.rentDueDay} of each month`}
        action={open.length > 0 ? <Pill tone={open.some((i) => i.displayStatus === "OVERDUE") ? "bad" : "info"}>{formatINR(owed)} to pay</Pill> : <Pill tone="good">All paid</Pill>}
      />
      {waiting.length > 0 && (
        <Callout>
          {home.owner.name} added {waiting.length === 1 ? "a bill" : `${waiting.length} bills`} to your next rent invoice: {waiting.map((b) => `${b.label} ${formatINR(b.amountPaise)}`).join("; ")}.
        </Callout>
      )}
      {invoices.isLoading ? (
        <Loading />
      ) : current ? (
        <>
          <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.4fr]">
            <Panel className="card-feature gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="text-[11.5px] font-semibold uppercase tracking-[.06em] text-muted-foreground">Invoice {current.number}</div>
                <InvoicePill i={current} />
              </div>
              <div>
                <div className="tabular font-display text-[52px] font-bold leading-none tracking-[-.03em]">{formatINR(current.outstandingPaise - current.pendingPaise)}</div>
                <div className="mt-2 text-[13px] text-muted-foreground">{periodLabel(current)} for {home.property.title} · due {fmtDate(current.dueDate)}</div>
              </div>
              <InvoiceBreakdown i={current} />
              {current.displayStatus === "OVERDUE" && home.lateFeePerDayPaise > 0 && (
                <div className="rounded-[10px] bg-white/10 px-3.5 py-3 text-[13px]">A late fee of {formatINR(home.lateFeePerDayPaise)} a day applies after {home.lateFeeGraceDays} days of grace{lateFeeCapText(home) ? `, up to ${lateFeeCapText(home)} for this invoice` : ""}, as agreed in your lease.</div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {current.upi && <PayByUpiButton invoice={current} />}
                {current.onlinePayable && <PayOnlineButton invoice={current} size={current.upi ? "default" : "lg"} />}
                {!offline && <Button variant="ghost" className="border-0" onClick={() => setOffline(true)}>{current.upi ? "Paid another way?" : "Record a cash/UPI payment"}</Button>}
              </div>
              <div className="text-[13px] text-muted-foreground">
                {current.upi
                  ? `Scan the QR or tap to open your UPI app: the money goes straight to ${home.owner.name}. Then add the UTR and a receipt screenshot, and ${home.owner.name} confirms it.`
                  : current.onlinePayable
                    ? `UPI, cards, net banking and wallets through Razorpay. The money goes straight to ${home.owner.name}'s verified bank account.`
                    : `Pay ${home.owner.name} directly, then record the payment here with a receipt so they can confirm it.`}
              </div>
            </Panel>
            <YearPanel all={all} next={current} />
          </div>
          {offline && (
            <Panel className="gap-3">
              <PanelTitle sub="Cash, UPI or a bank transfer: record it here with the receipt and your owner confirms it.">Record a payment to {home.owner.name}</PanelTitle>
              <OfflinePaymentForm invoice={current} onDone={() => setOffline(false)} />
            </Panel>
          )}
          {open.length > 1 && (
            <Panel className="gap-2">
              <PanelTitle sub="Pick one to pay">Unpaid invoices</PanelTitle>
              {open.map((i) => (
                <button
                  key={i.id}
                  onClick={() => { setPick(i.id); setOffline(false); }}
                  className={cn("flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left hover:bg-muted", i.id === current.id && "border-2 border-primary bg-accent text-accent-foreground")}
                >
                  <span><span className="font-semibold">{periodLabel(i)}</span><span className="block text-sm text-muted-foreground">Due {fmtShort(i.dueDate)}</span></span>
                  <span className="flex items-center gap-3"><span className="tabular font-semibold">{formatINR(i.outstandingPaise)}</span><InvoicePill i={i} /></span>
                </button>
              ))}
            </Panel>
          )}
        </>
      ) : (
        <Callout>You&apos;re all paid up. The next invoice is issued a week before it&apos;s due.</Callout>
      )}

      <Panel>
        <PanelTitle sub="Every invoice on this lease">Invoices</PanelTitle>
        {all.length ? (
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:font-semibold [&>th]:text-muted-foreground">
                <TableHead className="">Invoice</TableHead><TableHead>Due</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Payments</TableHead><TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {all.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="py-3 whitespace-normal"><div className="font-semibold">{periodLabel(i)}</div><div className="text-[13px] text-muted-foreground">{i.number}</div></TableCell>
                  <TableCell className="py-3 whitespace-nowrap">{fmtShort(i.dueDate)}</TableCell>
                  <TableCell className="tabular py-3 text-right">{formatINR(i.totalPaise)}</TableCell>
                  <TableCell className="py-3 whitespace-normal text-[13px] text-muted-foreground">
                    {i.payments.filter((p) => p.status !== "CREATED").map((p) => (
                      <div key={p.id} className="flex items-center gap-2">
                        <span className="tabular">{formatINR(p.amountPaise)}</span>
                        <span>{p.method ? billingLabel(p.method) : billingLabel(p.channel)}{p.paidAt ? `, ${fmtShort(p.paidAt)}` : ""}</span>
                        <Pill tone={toneFor(p.status)} className="px-1.5 py-0.5 text-[11px]">{billingLabel(p.status)}</Pill>
                      </div>
                    ))}
                  </TableCell>
                  <TableCell className="py-3 text-right"><InvoicePill i={i} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Empty>No invoices yet. Your first one is issued a week before rent is due.</Empty>
        )}
      </Panel>

      <Panel>
        <ReceiptsPanel leaseId={home.id} />
      </Panel>

      {statement.data && statement.data.lines.length > 0 && (
        <Panel>
          <PanelTitle sub={`Balance ${formatINR(statement.data.balancePaise)}`}>Statement</PanelTitle>
          <StatementTable s={statement.data} />
        </Panel>
      )}
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Payments />
    </RequireAuth>
  );
}
