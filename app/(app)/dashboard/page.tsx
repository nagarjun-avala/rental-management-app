"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatINR, label, type EnquiryDTO, type InvoiceListDTO, type LeaseDTO, type LeaseStatementDTO, type ListingDTO, type Paginated, type SavedSearchDTO } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { ScoreSummary } from "@/components/ScoreBits";
import { RatingPrompts } from "@/components/trust";
import { ButtonLink, Callout, Panel, PanelTitle, Empty, LoadingRows, Page, PageTitle, Pill, Stat, toneFor } from "@/components/common";
import { AmountSkeleton, LinesSkeleton, StatValueSkeleton } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { QuickSearch } from "@/components/QuickSearch";
import { NewYear2027 } from "@/components/new-year-2027";
import { api } from "@/lib/api";
import { isUpcoming, useLeases } from "@/lib/leases";
import { RequireAuth, useAuth } from "@/lib/auth";
import { SlaLine, TicketStatusPill } from "@/components/maintenance";
import { pct, useCredit, useTickets } from "@/lib/maintenance";
import { fmtDate, InvoiceBreakdown, InvoicePill, periodLabel, StatementTable } from "@/components/billing";
import { ArrowRightIcon, BellIcon, BellOffIcon, CheckIcon, FileTextIcon, PlusIcon, ShieldCheckIcon, WalletIcon, WrenchIcon, XIcon } from "lucide-react";

const fmtDay = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
// Time-based text is read on the client only: the server prerender can't know the visitor's clock,
// and rendering it there causes a hydration mismatch (React #418).
const noop = () => () => {};
const useClientNow = () => useSyncExternalStore(noop, () => Math.floor(Date.now() / 60_000), () => null);
const greeting = (min: number | null) => {
  if (min === null) return "Welcome back";
  const h = new Date(min * 60_000).getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

/** Phase 4: share or stop sharing my HomeTrust score with this enquiry's owner. */
function ShareToggle({ e }: { e: EnquiryDTO }) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => api<EnquiryDTO>(`/enquiries/${e.id}/share-score`, { method: e.scoreShared ? "DELETE" : "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enquiries"] }),
  });
  return (
    <Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate()} title={e.scoreShared ? "The owner will no longer see your score" : "Let this owner see your score and breakdown"}>
      {e.scoreShared ? "Stop sharing" : "Share score"}
    </Button>
  );
}

function RentCard({ home, loading }: { home?: LeaseDTO; loading: boolean }) {
  const invoices = useQuery({
    queryKey: ["invoices", "open"],
    queryFn: () => api<InvoiceListDTO>("/invoices?filter=OPEN"),
    enabled: !!home,
  });
  const open = (invoices.data?.items ?? []).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const next = open[0];
  const owed = open.reduce((s, i) => s + i.outstandingPaise, 0);
  return (
    <Panel className={`flex-[1_1_440px] gap-5 ${home ? "card-feature" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[11.5px] font-semibold uppercase tracking-[.06em] text-muted-foreground">
          {!home ? "Rent" : next ? `${periodLabel(next)} · due ${fmtDate(next.dueDate)}` : "Rent"}
        </h2>
        {next && <InvoicePill i={next} />}
      </div>
      {!home ? (
        loading ? <AmountSkeleton /> : <Empty>Your rent shows here once you accept a lease.</Empty>
      ) : next ? (
        <>
          <div className="tabular font-display text-[52px] font-bold leading-none tracking-[-.03em]">{formatINR(owed)}</div>
          <InvoiceBreakdown i={next} />
          {open.length > 1 && <div className="text-sm text-muted-foreground">Includes {open.length - 1} more unpaid {open.length === 2 ? "invoice" : "invoices"}.</div>}
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/payments" size="lg"><WalletIcon /> Pay {formatINR(owed)}</ButtonLink>
            <span className="text-sm text-muted-foreground">{next.upi ? "Pay by UPI straight to your owner" : next.onlinePayable ? "UPI, card or net banking" : "Paid your owner directly? Record it there."}</span>
          </div>
        </>
      ) : (
        <>
          <div className="tabular font-display text-[52px] font-bold leading-none tracking-[-.03em]">{formatINR(0)}</div>
          {invoices.isLoading ? <LinesSkeleton lines={2} /> : <div className="text-muted-foreground">{`All paid. ${formatINR(home.rentPaise + home.maintenancePaise)} a month, due on day ${home.rentDueDay}; the next invoice arrives a week before.`}</div>}
          <div><ButtonLink href="/payments" variant="outline">Payment history</ButtonLink></div>
        </>
      )}
    </Panel>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const leases = useLeases();
  const enquiries = useQuery({ queryKey: ["enquiries"], queryFn: () => api<{ items: EnquiryDTO[] }>("/enquiries/sent") });
  const saved = useQuery({ queryKey: ["saved"], queryFn: () => api<{ items: SavedSearchDTO[] }>("/saved-searches") });
  const latest = useQuery({ queryKey: ["latest"], queryFn: () => api<Paginated<ListingDTO>>("/listings?kind=RENT&pageSize=3") });
  const del = useMutation({
    mutationFn: (id: string) => api(`/saved-searches/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });
  const toggleAlerts = useMutation({
    mutationFn: (s: SavedSearchDTO) => api<SavedSearchDTO>(`/saved-searches/${s.id}`, { method: "PATCH", json: { alerts: !s.alerts } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });

  const all = leases.data?.items ?? [];
  const home = all.find((l) => (l.status === "ACTIVE" || l.status === "NOTICE") && !isUpcoming(l)) ?? all.find((l) => l.status === "ACTIVE");
  const statement = useQuery({ queryKey: ["statement", home?.id], queryFn: () => api<LeaseStatementDTO>(`/leases/${home!.id}/statement`), enabled: !!home });
  const offers = all.filter((l) => l.status === "PENDING_TENANT");
  const history = useQuery({ queryKey: ["invoices", home?.id], queryFn: () => api<InvoiceListDTO>(`/invoices?leaseId=${home!.id}&pageSize=100`), enabled: !!home });
  const paidRent = (history.data?.items ?? []).filter((i) => i.kind === "RENT" && i.status === "PAID");
  const onTime = paidRent.filter((i) => i.paidOnTime).length;
  const credits = (history.data?.items ?? []).reduce((s, i) => s + i.creditPaise, 0);
  const tickets = useTickets();
  const credit = useCredit(home?.id);
  const toQuery = (f: Record<string, unknown>) =>
    // A saved map area opens on the map.
    new URLSearchParams([...Object.entries(f).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v)]), ...(f.north != null ? [["view", "map"]] : [])]).toString();
  const nowMin = useClientNow();
  const today = nowMin === null ? "\u00a0" : new Date(nowMin * 60_000).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Page>
      <PageTitle
        eyebrow={today}
        title={`${greeting(nowMin)}, ${user?.name.split(" ")[0] ?? ""}`}
        sub={
          home
            ? `${home.property.addressLine1}, ${home.property.locality}, ${home.property.city} · Lease ends ${fmtDay(home.endDate)}`
            : leases.isLoading ? " " : "You don't have an active lease yet. Find a home below."
        }
        action={
          home && (
            <>
              <ButtonLink href={`/leases/${home.id}`} variant="outline"><FileTextIcon /> View lease</ButtonLink>
              <ButtonLink href="/payments"><WalletIcon /> Pay rent</ButtonLink>
            </>
          )
        }
      />
      <NewYear2027 message="Wishing you a happy home and a great year ahead." />

      {offers.map((l) => (
        <Callout key={l.id} className="flex flex-wrap items-center justify-between gap-3 border border-primary text-[15px]">
          <span><b>{l.owner.name}</b> {l.renewedFromId ? "offered to renew your lease for" : "sent you a lease for"} <b>{l.property.title}</b> at {formatINR(l.rentPaise)}/month.</span>
          <ButtonLink href={`/leases/${l.id}`}>Review and accept</ButtonLink>
        </Callout>
      ))}

      <RatingPrompts />

      <div className="flex flex-wrap items-stretch gap-5">
        <RentCard home={home} loading={leases.isLoading} />

        <Panel className="flex-[1.4_1_560px] gap-5">
          <PanelTitle action={<Link href="/hometrust" className="inline-flex items-center gap-1 text-[14.5px] font-semibold text-primary">Details <ArrowRightIcon className="size-3.5" /></Link>}>Your HomeTrust score</PanelTitle>
          <ScoreSummary />
          <div className="border-t pt-3.5 text-sm text-muted-foreground">Next steps to raise it: keep paying before the due date, log repairs with a bill so they count as property care, and <Link href="/verification" className="font-semibold text-primary">verify your ID, income and references</Link>.</div>
        </Panel>
      </div>

      {home && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-5">
          <Stat icon={<CheckIcon />} label="Paid on time" value={history.data ? `${onTime} of ${paidRent.length}` : history.isLoading ? <StatValueSkeleton /> : "–"} sub="Rent invoices on this lease" />
          <Stat icon={<WrenchIcon />} label="Repair credits" value={history.data ? formatINR(credits) : history.isLoading ? <StatValueSkeleton /> : "–"} sub="Taken off your rent" />
          <Stat icon={<ShieldCheckIcon />} label="Deposit held" value={formatINR(home.depositPaise)} sub="Refundable on move-out" />
        </div>
      )}

      <div className="flex flex-wrap items-stretch gap-5">
        <Panel className="flex-[1_1_520px]">
          <PanelTitle action={home && <ButtonLink href="/maintenance" variant="outline"><PlusIcon /> Raise a ticket</ButtonLink>}>Maintenance</PanelTitle>
          {tickets.data?.items.length ? (
            <div className="flex flex-col">
              {tickets.data.items.slice(0, 4).map((t) => (
                <Link key={t.id} href={`/maintenance/${t.id}`} className="flex items-center justify-between gap-4 border-t border-line-soft py-3.5 first:border-t-0">
                  <div className="min-w-0"><div className="font-semibold hover:text-accent-foreground">{t.title}</div><SlaLine t={t} /></div>
                  <TicketStatusPill s={t.status} />
                </Link>
              ))}
            </div>
          ) : (
            tickets.isLoading ? <LoadingRows /> : <Empty>{home ? "No tickets. Raise one when something needs fixing." : "Tickets open once you have a lease."}</Empty>
          )}
          {home && <Callout tone="muted">Paid for a repair yourself? Upload the bill. Once your owner approves it, the amount comes off your next rent, up to {credit.data ? pct(credit.data.capBps) : "30%"} of a month&apos;s rent per invoice; the rest carries forward.</Callout>}
        </Panel>

        <Panel className="flex-[1_1_520px]">
          <PanelTitle action={home ? <Link href="/payments" className="text-[14.5px] font-semibold text-primary">See all</Link> : undefined}>Rent ledger</PanelTitle>
          {statement.data?.lines.length ? (
            <StatementTable s={statement.data} limit={6} />
          ) : (
            home && statement.isLoading ? <LoadingRows rows={4} /> : <Empty>{home ? "Nothing billed yet." : "Your rent history appears here once you have a lease."}</Empty>
          )}
        </Panel>
      </div>

      <div className="flex flex-wrap items-stretch gap-5">
        <Panel className="flex-[1_1_520px]">
          <PanelTitle sub="Owners you have contacted">My enquiries</PanelTitle>
          {enquiries.data?.items.length ? (
            <div className="flex flex-col">
              {enquiries.data.items.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-4 border-t border-line-soft py-3 first:border-t-0">
                  <div className="min-w-0">
                    <Link href={`/listings/${e.listing.id}`} className="font-semibold hover:text-accent-foreground">{e.listing.title}</Link>
                    <div className="text-sm text-muted-foreground">Sent {fmtDay(e.createdAt)}{e.listing.kind === "RENT" ? (e.scoreShared ? " · HomeTrust score shared" : " · score not shared") : ""}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {e.listing.kind === "RENT" && <ShareToggle e={e} />}
                    <Pill tone={toneFor(e.status)}>{label(e.status)}</Pill>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            enquiries.isLoading ? <LoadingRows /> : <Empty>You haven&apos;t contacted any owners yet.</Empty>
          )}
        </Panel>
        <Panel className="flex-[1_1_520px]">
          <PanelTitle sub="Run them again with one click. With the bell on, we tell you when a new home matches.">Saved searches</PanelTitle>
          {saved.data?.items.length ? (
            <ul className="flex flex-wrap gap-2">
              {saved.data.items.map((s) => (
                <li key={s.id} className="flex items-center gap-2 rounded-full bg-muted py-1.5 pl-3.5 pr-2 text-sm">
                  <Link href={`/search?${toQuery(s.filters)}`} className="font-medium hover:text-accent-foreground">{s.name}</Link>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-pressed={s.alerts}
                    aria-label={s.alerts ? `Turn off new home alerts for ${s.name}` : `Turn on new home alerts for ${s.name}`}
                    title={s.alerts ? "Alerts on: we tell you when a new home matches" : "Alerts off"}
                    className={s.alerts ? "rounded-full text-accent-foreground" : "rounded-full text-muted-foreground"}
                    disabled={toggleAlerts.isPending && toggleAlerts.variables?.id === s.id}
                    onClick={() => toggleAlerts.mutate(s)}
                  >
                    {s.alerts ? <BellIcon /> : <BellOffIcon />}
                  </Button>
                  <Button variant="ghost" size="icon-xs" aria-label={`Delete ${s.name}`} className="rounded-full text-muted-foreground hover:bg-bad-bg hover:text-bad-fg" onClick={() => del.mutate(s.id)}><XIcon /></Button>
                </li>
              ))}
            </ul>
          ) : (
            saved.isLoading ? <LoadingRows /> : <Empty>Save a search from the Find a home page to come back to it and get alerts when a new home matches.</Empty>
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
        <PanelTitle sub="Homes whose minimum HomeTrust score you meet are marked on each listing" action={<Link href="/search" className="inline-flex items-center gap-1 text-[14.5px] font-semibold text-primary">Find a home <ArrowRightIcon className="size-3.5" /></Link>}>Homes you might like</PanelTitle>
        <QuickSearch />
        {latest.data?.items.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5">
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
