"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatINR, label, rupeesToPaise, type EnquiryDTO, type LeaseDTO, type ListingDTO, type Paginated, type SavedSearchDTO } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { ScoreSummary } from "@/components/ScoreBits";
import { Button, ButtonLink, Callout, Card, CardTitle, Empty, Input, Page, Pill, SampleTag, Segmented, Select, toneFor } from "@/components/ui";
import { api } from "@/lib/api";
import { RequireAuth, useAuth } from "@/lib/auth";
import { DEMO_LEDGER, DEMO_TICKETS } from "@/lib/demo";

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
      <label className="flex flex-[1_1_180px] flex-col gap-1 text-[13px] text-muted">City or area<Input name="city" placeholder="Bengaluru" /></label>
      <label className="flex flex-[1_1_180px] flex-col gap-1 text-[13px] text-muted">{kind === "RENT" ? "Monthly budget up to (₹)" : "Budget up to (₹)"}<Input name="max" type="number" min={0} placeholder="50000" /></label>
      <label className="flex flex-[1_1_140px] flex-col gap-1 text-[13px] text-muted">
        Bedrooms
        <Select name="beds" defaultValue="">
          <option value="">Any</option>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} BHK or more</option>)}
        </Select>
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
          <div className="text-sm text-muted">{today}</div>
          <h1 className="mb-1 mt-0.5 font-display text-[34px] font-bold leading-tight">{greeting()}, {user?.name.split(" ")[0]}</h1>
          <div className="text-muted">
            {home
              ? `${home.property.addressLine1}, ${home.property.locality}, ${home.property.city} · Lease ends ${fmtDay(home.endDate)}`
              : leases.isLoading ? " " : "You don't have an active lease yet. Find a home below."}
          </div>
        </div>
        {home && <ButtonLink href={`/leases/${home.id}`} variant="secondary">View lease</ButtonLink>}
      </div>

      {offers.map((l) => (
        <Callout key={l.id} className="flex flex-wrap items-center justify-between gap-3 border border-primary text-[15px]">
          <span><b>{l.owner.name}</b> sent you a lease for <b>{l.property.title}</b> at {formatINR(l.rentPaise)}/month.</span>
          <ButtonLink href={`/leases/${l.id}`}>Review and accept</ButtonLink>
        </Callout>
      ))}

      <div className="flex flex-wrap items-stretch gap-6">
        <Card className="flex-[1_1_440px] gap-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-[.1em] text-muted">
              {home ? `Rent due on day ${home.rentDueDay} of each month` : "Rent due 5 December"}
            </h2>
            {home ? <Pill tone="info">Online payment in Phase 2</Pill> : <SampleTag phase={2} />}
          </div>
          {home ? (
            <>
              <div className="tabular font-display text-[56px] font-bold leading-none">{formatINR(home.rentPaise + home.maintenancePaise)}</div>
              <div className="flex flex-col">
                <div className="flex justify-between border-t border-line py-2.5"><span className="text-muted">Monthly rent</span><span className="tabular">{formatINR(home.rentPaise)}</span></div>
                <div className="flex justify-between border-t border-line py-2.5"><span className="text-muted">Maintenance</span><span className="tabular">{home.maintenancePaise ? formatINR(home.maintenancePaise) : "Included"}</span></div>
                <div className="flex justify-between border-t border-line py-2.5"><span className="font-semibold">Total each month</span><span className="tabular font-semibold">{formatINR(home.rentPaise + home.maintenancePaise)}</span></div>
              </div>
            </>
          ) : (
            <>
              <div className="tabular font-display text-[56px] font-bold leading-none">₹28,500</div>
              <div className="flex flex-col">
                <div className="flex justify-between border-t border-line py-2.5"><span className="text-muted">Monthly rent</span><span className="tabular">₹30,000</span></div>
                <div className="flex justify-between border-t border-line py-2.5"><span className="text-muted">Repair credit, geyser (approved 24 Nov)</span><span className="tabular font-semibold text-tintfg">−₹1,500</span></div>
                <div className="flex justify-between border-t border-line py-2.5"><span className="font-semibold">Net due</span><span className="tabular font-semibold">₹28,500</span></div>
              </div>
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/payments" size="lg">Pay rent</ButtonLink>
            <span className="text-sm text-muted">UPI, card and autopay arrive in Phase 2</span>
          </div>
        </Card>

        <Card className="flex-[1.4_1_560px] gap-5">
          <CardTitle action={<SampleTag phase={4} />}>Your HomeTrust score</CardTitle>
          <ScoreSummary />
          <div className="border-t border-line pt-3.5 text-sm text-muted">Next steps to raise it: keep paying before the due date, and log repairs with a bill so they count as property care.</div>
        </Card>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Card className="flex-[1_1_520px]">
          <CardTitle action={<div className="flex flex-wrap items-center gap-2.5"><SampleTag phase={3} /><ButtonLink href="/maintenance">Raise a ticket</ButtonLink></div>}>Maintenance</CardTitle>
          <div className="flex flex-col">
            {DEMO_TICKETS.map((t) => (
              <div key={t.title} className="flex items-center justify-between gap-4 border-t border-line py-3.5">
                <div className="min-w-0"><div className="font-semibold">{t.title}</div><div className="text-sm text-muted">{t.meta}</div></div>
                <Pill tone={t.tone}>{t.status}</Pill>
              </div>
            ))}
          </div>
          <Callout tone="muted">Paid for a repair yourself? Upload the bill. Once your owner approves it, the amount comes off your next rent. Limit: 30% of one month&apos;s rent per lease.</Callout>
        </Card>

        <Card className="flex-[1_1_520px]">
          <CardTitle action={<SampleTag phase={2} />}>Rent ledger</CardTitle>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[.08em] text-muted">
                  <th className="py-2 font-semibold">Date</th><th className="px-2 py-2 font-semibold">Item</th>
                  <th className="px-2 py-2 text-right font-semibold">Amount</th><th className="py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_LEDGER.map((r) => (
                  <tr key={r.date + r.item} className="border-t border-line">
                    <td className="whitespace-nowrap py-3 text-muted">{r.date}</td><td className="px-2 py-3">{r.item}</td>
                    <td className="tabular whitespace-nowrap px-2 py-3 text-right">{r.amount}</td>
                    <td className="py-3 text-right"><Pill tone={r.tone}>{r.status}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Card className="flex-[1_1_520px]">
          <CardTitle sub="Owners you have contacted">My enquiries</CardTitle>
          {enquiries.data?.items.length ? (
            <div className="flex flex-col">
              {enquiries.data.items.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-4 border-t border-line py-3">
                  <div className="min-w-0">
                    <Link href={`/listings/${e.listing.id}`} className="font-semibold hover:text-tintfg">{e.listing.title}</Link>
                    <div className="text-sm text-muted">Sent {fmtDay(e.createdAt)}</div>
                  </div>
                  <Pill tone={toneFor(e.status)}>{label(e.status)}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>{enquiries.isLoading ? "Loading…" : "You haven't contacted any owners yet."}</Empty>
          )}
        </Card>
        <Card className="flex-[1_1_520px]">
          <CardTitle sub="Run them again with one click">Saved searches</CardTitle>
          {saved.data?.items.length ? (
            <ul className="flex flex-wrap gap-2">
              {saved.data.items.map((s) => (
                <li key={s.id} className="flex items-center gap-2 rounded-full bg-surface2 py-1.5 pl-3.5 pr-2 text-sm">
                  <Link href={`/search?${toQuery(s.filters)}`} className="font-medium hover:text-tintfg">{s.name}</Link>
                  <button type="button" aria-label={`Delete ${s.name}`} className="rounded-full px-1.5 text-muted hover:text-redfg" onClick={() => del.mutate(s.id)}>×</button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{saved.isLoading ? "Loading…" : "Save a search from the Find a home page to come back to it."}</Empty>
          )}
          {all.filter((l) => !["PENDING_TENANT"].includes(l.status)).length > 0 && (
            <div className="border-t border-line pt-3">
              <div className="mb-2 font-semibold">Leases</div>
              {all.filter((l) => l.status !== "PENDING_TENANT").map((l) => (
                <Link key={l.id} href={`/leases/${l.id}`} className="flex items-center justify-between gap-3 py-1.5 hover:text-tintfg">
                  <span>{l.property.title}</span>
                  <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="gap-5">
        <CardTitle action={<span className="text-sm text-muted">Score matching against each owner&apos;s minimum arrives in Phase 4</span>}>Find a home</CardTitle>
        <QuickSearch />
        {latest.data?.items.length ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
            {latest.data.items.map((l) => <ListingCard key={l.id} l={l} surface="bg" />)}
          </div>
        ) : null}
      </Card>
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
