"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatINR, label, rupeesToPaise, type EnquiryDTO, type LeaseDTO, type ListingDTO, type Paginated, type SavedSearchDTO } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { ScoreSummary } from "@/components/ScoreBits";
import { ButtonLink, Callout, Panel, PanelTitle, Empty, Page, Pill, SampleTag, Segmented, toneFor } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect } from "@/components/form-select";
import { api } from "@/lib/api";
import { RequireAuth, useAuth } from "@/lib/auth";
import { DEMO_LEDGER, DEMO_TICKETS } from "@/lib/demo";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { XIcon } from "lucide-react";

const fmtDay = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function QuickSearch() {
  const router = useRouter();
  const [kind, setKind] = useState<"RENT" | "SALE">("RENT");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const q = new URLSearchParams({ kind });
    const city = String(f.get("city") ?? "").trim();
    if (city) q.set("city", city);
    const max = Number(f.get("max"));
    if (max > 0) q.set("maxPrice", String(rupeesToPaise(max)));
    const beds = String(f.get("beds") ?? "");
    if (beds) q.set("minBedrooms", beds);
    router.push(`/search?${q}`);
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <Segmented value={kind} onChange={setKind} options={[{ value: "RENT", label: "Rent" }, { value: "SALE", label: "Buy" }]} />
      <label className="flex flex-[1_1_180px] flex-col gap-1 text-[13px] text-muted-foreground">City or area<Input name="city" placeholder="Bengaluru" /></label>
      <label className="flex flex-[1_1_180px] flex-col gap-1 text-[13px] text-muted-foreground">{kind === "RENT" ? "Monthly budget up to (₹)" : "Budget up to (₹)"}<Input name="max" type="number" min={0} placeholder="50000" /></label>
      <label className="flex flex-[1_1_140px] flex-col gap-1 text-[13px] text-muted-foreground">
        Bedrooms
        <FormSelect name="beds" options={[{ value: "", label: "Any" }, ...[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} BHK or more` }))]} />
      </label>
      <Button type="submit" className="px-6">Search</Button>
    </form>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const leases = useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases") });
  const enquiries = useQuery({ queryKey: ["enquiries"], queryFn: () => api<{ items: EnquiryDTO[] }>("/enquiries/sent") });
  const saved = useQuery({ queryKey: ["saved"], queryFn: () => api<{ items: SavedSearchDTO[] }>("/saved-searches") });
  const latest = useQuery({ queryKey: ["latest"], queryFn: () => api<Paginated<ListingDTO>>("/listings?kind=RENT&pageSize=3") });
  const del = useMutation({
    mutationFn: (id: string) => api(`/saved-searches/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });

  const all = leases.data?.items ?? [];
  const home = all.find((l) => l.status === "ACTIVE" || l.status === "NOTICE");
  const offers = all.filter((l) => l.status === "PENDING_TENANT");
  const toQuery = (f: Record<string, unknown>) =>
    new URLSearchParams(Object.entries(f).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v)])).toString();
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted-foreground">{today}</div>
          <h1 className="mb-1 mt-0.5 font-display text-[34px] font-bold leading-tight">{greeting()}, {user?.name.split(" ")[0]}</h1>
          <div className="text-muted-foreground">
            {home
              ? `${home.property.addressLine1}, ${home.property.locality}, ${home.property.city} · Lease ends ${fmtDay(home.endDate)}`
              : leases.isLoading ? " " : "You don't have an active lease yet. Find a home below."}
          </div>
        </div>
        {home && <ButtonLink href={`/leases/${home.id}`} variant="outline">View lease</ButtonLink>}
      </div>

      {offers.map((l) => (
        <Callout key={l.id} className="flex flex-wrap items-center justify-between gap-3 border border-primary text-[15px]">
          <span><b>{l.owner.name}</b> sent you a lease for <b>{l.property.title}</b> at {formatINR(l.rentPaise)}/month.</span>
          <ButtonLink href={`/leases/${l.id}`}>Review and accept</ButtonLink>
        </Callout>
      ))}

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1_1_440px] gap-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">
              {home ? `Rent due on day ${home.rentDueDay} of each month` : "Rent due 5 December"}
            </h2>
            {home ? <Pill tone="info">Online payment in Phase 2</Pill> : <SampleTag phase={2} />}
          </div>
          {home ? (
            <>
              <div className="tabular font-display text-[56px] font-bold leading-none">{formatINR(home.rentPaise + home.maintenancePaise)}</div>
              <div className="flex flex-col">
                <div className="flex justify-between border-t py-2.5"><span className="text-muted-foreground">Monthly rent</span><span className="tabular">{formatINR(home.rentPaise)}</span></div>
                <div className="flex justify-between border-t py-2.5"><span className="text-muted-foreground">Maintenance</span><span className="tabular">{home.maintenancePaise ? formatINR(home.maintenancePaise) : "Included"}</span></div>
                <div className="flex justify-between border-t py-2.5"><span className="font-semibold">Total each month</span><span className="tabular font-semibold">{formatINR(home.rentPaise + home.maintenancePaise)}</span></div>
              </div>
            </>
          ) : (
            <>
              <div className="tabular font-display text-[56px] font-bold leading-none">₹28,500</div>
              <div className="flex flex-col">
                <div className="flex justify-between border-t py-2.5"><span className="text-muted-foreground">Monthly rent</span><span className="tabular">₹30,000</span></div>
                <div className="flex justify-between border-t py-2.5"><span className="text-muted-foreground">Repair credit, geyser (approved 24 Nov)</span><span className="tabular font-semibold text-accent-foreground">−₹1,500</span></div>
                <div className="flex justify-between border-t py-2.5"><span className="font-semibold">Net due</span><span className="tabular font-semibold">₹28,500</span></div>
              </div>
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/payments" size="lg">Pay rent</ButtonLink>
            <span className="text-sm text-muted-foreground">UPI, card and autopay arrive in Phase 2</span>
          </div>
        </Panel>

        <Panel className="flex-[1.4_1_560px] gap-5">
          <PanelTitle action={<SampleTag phase={4} />}>Your HomeTrust score</PanelTitle>
          <ScoreSummary />
          <div className="border-t pt-3.5 text-sm text-muted-foreground">Next steps to raise it: keep paying before the due date, and log repairs with a bill so they count as property care.</div>
        </Panel>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1_1_520px]">
          <PanelTitle action={<div className="flex flex-wrap items-center gap-2.5"><SampleTag phase={3} /><ButtonLink href="/maintenance">Raise a ticket</ButtonLink></div>}>Maintenance</PanelTitle>
          <div className="flex flex-col">
            {DEMO_TICKETS.map((t) => (
              <div key={t.title} className="flex items-center justify-between gap-4 border-t py-3.5">
                <div className="min-w-0"><div className="font-semibold">{t.title}</div><div className="text-sm text-muted-foreground">{t.meta}</div></div>
                <Pill tone={t.tone}>{t.status}</Pill>
              </div>
            ))}
          </div>
          <Callout tone="muted">Paid for a repair yourself? Upload the bill. Once your owner approves it, the amount comes off your next rent. Limit: 30% of one month&apos;s rent per lease.</Callout>
        </Panel>

        <Panel className="flex-[1_1_520px]">
          <PanelTitle action={<SampleTag phase={2} />}>Rent ledger</PanelTitle>
          <Table className="min-w-[420px]">
            <TableHeader>
              <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent">
                <TableHead className="pl-0 font-semibold text-muted-foreground">Date</TableHead><TableHead className="font-semibold text-muted-foreground">Item</TableHead>
                <TableHead className="text-right font-semibold text-muted-foreground">Amount</TableHead><TableHead className="pr-0 text-right font-semibold text-muted-foreground">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {DEMO_LEDGER.map((r) => (
                <TableRow key={r.date + r.item}>
                  <TableCell className="py-3 pl-0 text-muted-foreground">{r.date}</TableCell><TableCell className="whitespace-normal py-3">{r.item}</TableCell>
                  <TableCell className="tabular py-3 text-right">{r.amount}</TableCell>
                  <TableCell className="py-3 pr-0 text-right"><Pill tone={r.tone}>{r.status}</Pill></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1_1_520px]">
          <PanelTitle sub="Owners you have contacted">My enquiries</PanelTitle>
          {enquiries.data?.items.length ? (
            <div className="flex flex-col">
              {enquiries.data.items.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-4 border-t py-3">
                  <div className="min-w-0">
                    <Link href={`/listings/${e.listing.id}`} className="font-semibold hover:text-accent-foreground">{e.listing.title}</Link>
                    <div className="text-sm text-muted-foreground">Sent {fmtDay(e.createdAt)}</div>
                  </div>
                  <Pill tone={toneFor(e.status)}>{label(e.status)}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>{enquiries.isLoading ? "Loading…" : "You haven't contacted any owners yet."}</Empty>
          )}
        </Panel>
        <Panel className="flex-[1_1_520px]">
          <PanelTitle sub="Run them again with one click">Saved searches</PanelTitle>
          {saved.data?.items.length ? (
            <ul className="flex flex-wrap gap-2">
              {saved.data.items.map((s) => (
                <li key={s.id} className="flex items-center gap-2 rounded-full bg-muted py-1.5 pl-3.5 pr-2 text-sm">
                  <Link href={`/search?${toQuery(s.filters)}`} className="font-medium hover:text-accent-foreground">{s.name}</Link>
                  <Button variant="ghost" size="icon-xs" aria-label={`Delete ${s.name}`} className="rounded-full text-muted-foreground hover:bg-bad-bg hover:text-bad-fg" onClick={() => del.mutate(s.id)}><XIcon /></Button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{saved.isLoading ? "Loading…" : "Save a search from the Find a home page to come back to it."}</Empty>
          )}
          {all.filter((l) => !["PENDING_TENANT"].includes(l.status)).length > 0 && (
            <div className="border-t pt-3">
              <div className="mb-2 font-semibold">Leases</div>
              {all.filter((l) => l.status !== "PENDING_TENANT").map((l) => (
                <Link key={l.id} href={`/leases/${l.id}`} className="flex items-center justify-between gap-3 py-1.5 hover:text-accent-foreground">
                  <span>{l.property.title}</span>
                  <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel className="gap-5">
        <PanelTitle action={<span className="text-sm text-muted-foreground">Score matching against each owner&apos;s minimum arrives in Phase 4</span>}>Find a home</PanelTitle>
        <QuickSearch />
        {latest.data?.items.length ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
            {latest.data.items.map((l) => <ListingCard key={l.id} l={l} surface="bg" />)}
          </div>
        ) : null}
      </Panel>
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  );
}
