import Link from "next/link";
import { Suspense } from "react";
import type { ListingDTO, Paginated } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { ThemeToggle } from "@/components/theme";
import { ArrowRightIcon, CheckIcon, SparklesIcon } from "lucide-react";
import { Bar, ButtonLink, Eyebrow, Gauge, Logo, Pill, Row } from "@/components/common";
import { QuickSearch } from "@/components/QuickSearch";
import { LegalLinks } from "@/components/Shell";
import { OWNER_APP_URL } from "@/lib/links";
import { serverGet } from "@/lib/server-api";
import { HTS_MODEL } from "@/contracts";
import { ListingGridSkeleton } from "@/components/loading";

// Weights come from the live model (contracts/scores.ts); the bar values in the hero card are an illustration.
const cats = (role: "TENANT" | "OWNER") => HTS_MODEL.roles[role].map((c) => ({ name: c.label, weight: `${Math.round(c.weight * 100)}%` }));
const TENANT_CATEGORIES = cats("TENANT");
const OWNER_CATEGORIES = cats("OWNER");
const ILLUSTRATION = [96, 88, 74, 91];

const FOR_TENANTS = [
  { k: "Find a home to rent or buy", v: "Filters show the owner's minimum score next to yours, so you know before you apply." },
  { k: "Pay rent by UPI, straight to your owner", v: "Pay from your own UPI app, record it with the reference, and get a receipt you can use as HRA proof once your owner confirms." },
  { k: "Raise a ticket, or fix it yourself", v: "Pay for a small repair, upload the bill, and the approved amount comes off your next rent." },
  { k: "Build a score you can carry", v: "On-time rent and careful tenancies raise your score for every future home." },
];
const FOR_OWNERS = [
  { k: "List properties in minutes", v: "Set rent, deposit, house rules and a minimum tenant score for each home." },
  { k: "Track rent automatically", v: "Invoices, reminders, late fees and receipts are created for you. Tenants pay your UPI ID directly and you confirm each payment." },
  { k: "Run maintenance in one queue", v: "Assign vendors, track response times and approve tenant-paid repairs." },
  { k: "See who you are renting to", v: "Applicants can share their HomeTrust score and category breakdown with you, by consent." },
];

const STEPS = [
  ["Find", "Search verified homes and see the owner's minimum score before you visit."],
  ["Rent", "Accept your lease online and pay rent by UPI straight to your owner, with a receipt for every confirmed payment."],
  ["Grow", "Every on-time payment and fair repair builds a score you keep for every future home."],
];

export default function Landing() {
  return (
    <div className="text-[15px] leading-[1.55]">
      <header className="sticky top-0 z-30 border-b border-[#1c2347] bg-[#0d1230] text-white dark:bg-[#070a1e]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3.5 sm:px-8">
          <Logo className="text-white" />
          <nav aria-label="Main" className="hidden flex-wrap gap-1 md:flex">
            {[["/search", "Find a home"], ["#score", "How HomeTrust works"], ["#owners", "For owners"], ["#tenants", "For tenants"]].map(([h, t]) => (
              <Link key={h} href={h} className="rounded-[10px] px-3.5 py-2 text-[14.5px] font-medium text-[#a3a8c9] hover:text-white">{t}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2.5">
            <ThemeToggle className="rounded-[10px] border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white dark:bg-transparent" />
            <Link href="/login" className="px-2 font-semibold">Sign in</Link>
            <ButtonLink href="/register" size="sm" className="px-4">Get started</ButtonLink>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#0d1230] pt-20 text-white dark:bg-[#0a0e27]">
        <div aria-hidden="true" className="glow-violet absolute left-1/2 top-[-200px] h-[800px] w-[1200px] -translate-x-1/2" />
        <div className="relative mx-auto flex max-w-[1320px] flex-col items-center px-4 text-center sm:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-[13px] text-[#d7d4ff]">
            <SparklesIcon className="size-3.5" /> Rent, repairs and reputation in one place
          </span>
          <h1 className="mb-[18px] mt-6 font-display text-[clamp(40px,6vw,68px)] font-extrabold leading-[1.05] tracking-[-.04em] [text-wrap:balance]">
            The rental platform
            <br />
            that <span className="text-grad">scores trust</span>, both ways.
          </h1>
          <p className="mb-[34px] max-w-[640px] text-lg text-[#b4b8d6]">
            Pay rent by UPI, log repairs for credit, and carry a 300–900 HomeTrust score to your next home. Owners get paid straight to their bank.
          </p>
          <div className="w-full max-w-[960px] rounded-2xl border bg-card p-[18px] text-left text-foreground shadow-[0_20px_60px_rgba(0,0,0,.12)] dark:shadow-[0_20px_60px_rgba(0,0,0,.45)]">
            <QuickSearch />
          </div>
          <div aria-label="Example screens" className="mt-14 grid w-full max-w-[1100px] translate-y-10 gap-5 text-left text-foreground md:grid-cols-[1fr_1.15fr_1fr]">
            <div className="mt-10 hidden flex-col items-center rounded-[18px] bg-card p-[22px] shadow-[0_30px_60px_rgba(0,0,0,.35)] md:flex">
              <div className="flex w-full items-center justify-between"><Eyebrow>HomeTrust</Eyebrow><Pill tone="good">Example</Pill></div>
              <Gauge score={782} width={190} />
              <Pill tone="good">Excellent</Pill>
            </div>
            <div className="rounded-[18px] bg-card p-[22px] shadow-[0_30px_60px_rgba(0,0,0,.35)]">
              <div className="flex items-center justify-between"><Eyebrow>Monthly rent</Eyebrow><Pill tone="warn">Due in 2 days</Pill></div>
              <b className="tabular my-2 block text-[34px] font-extrabold">₹39,000</b>
              <Row k="Rent" v="₹38,000" />
              <Row k="Maintenance" v="₹2,500" />
              <Row k="Repair credit" v="−₹1,500" />
            </div>
            <div className="mt-10 hidden rounded-[18px] bg-card p-[22px] shadow-[0_30px_60px_rgba(0,0,0,.35)] md:block">
              <Eyebrow>Collected this year</Eyebrow>
              <b className="tabular my-2 block text-[34px] font-extrabold">₹6,48,400</b>
              <div className="mt-2.5 flex h-[120px] items-end gap-1.5">
                {[60, 72, 68, 80, 76, 90, 84, 95, 88, 100, 96, 40].map((h, i) => <i key={i} className="bar-grad flex-1 rounded" style={{ height: `${h}%` }} />)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1320px] flex-col gap-20 px-4 pb-20 pt-[120px] sm:px-8">
        {/* Fetched per request: under cacheComponents it streams in behind <Suspense>. */}
        <Suspense fallback={<ListingGridSkeleton count={3} min={300} />}>
          <LatestListings />
        </Suspense>

        <section>
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mb-7 mt-2 max-w-[640px] font-display text-[38px] font-bold leading-tight tracking-[-.025em]">Renting that remembers you did it right</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map(([k, v], i) => (
              <div key={k} className="rounded-2xl border bg-card p-7 shadow-card">
                <span className="tabular grid size-11 place-items-center rounded-xl bg-accent text-[15px] font-bold text-primary">0{i + 1}</span>
                <h3 className="mb-2 mt-[22px] font-display text-2xl font-bold tracking-[-.025em]">{k}</h3>
                <p className="text-muted-foreground">{v}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="score" className="grid scroll-mt-24 items-center gap-14 lg:grid-cols-2">
          <div>
            <Eyebrow>HomeTrust score</Eyebrow>
            <h2 className="mb-4 mt-2 font-display text-[38px] font-bold leading-tight tracking-[-.025em]">One number from 300 to 900. Built only from how you rent.</h2>
            <p className="text-[16.5px] text-muted-foreground">
              It is recalculated after every payment, ticket, repair and review. Recent history counts more than old history, and new users start from a neutral position instead of a low one. Age, gender, religion, caste and neighbourhood are never used.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {[["Tenant score", TENANT_CATEGORIES], ["Owner score", OWNER_CATEGORIES]].map(([t, cats]) => (
                <div key={t as string}>
                  <div className="mb-1.5 font-bold">{t as string}</div>
                  {(cats as { name: string; weight: string }[]).map((c) => <Row key={c.name} k={c.name} v={c.weight} />)}
                </div>
              ))}
            </div>
          </div>
          <div className="card-feature rounded-2xl p-6">
            <div className="flex flex-wrap items-center gap-7">
              <div className="flex flex-col items-center gap-1">
                <Gauge score={782} width={210} />
                <Pill tone="good">Excellent</Pill>
                <div className="text-[13px] text-muted-foreground">An example score</div>
              </div>
              <div className="flex min-w-[220px] flex-1 flex-col gap-3">
                {TENANT_CATEGORIES.slice(0, 4).map((c, i) => <Bar key={c.name} name={c.name} weight={c.weight} value={ILLUSTRATION[i]!} />)}
              </div>
            </div>
          </div>
        </section>

        <section id="tenants" className="grid scroll-mt-24 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-7 shadow-card">
            <h2 className="mb-2 font-display text-2xl font-bold tracking-[-.025em]">For tenants</h2>
            {FOR_TENANTS.map((t) => <Item key={t.k} {...t} />)}
            <ButtonLink href="/register" className="mt-4">Create a tenant account</ButtonLink>
          </div>
          <div className="rounded-2xl border bg-card p-7 shadow-card">
            <h2 className="mb-2 font-display text-2xl font-bold tracking-[-.025em]">A low score is a conversation, not a wall</h2>
            <p className="text-muted-foreground">Owners can set a minimum score per home. Tenants below it see what to improve and can offer a guarantor or a higher deposit.</p>
            <p className="mt-3 text-muted-foreground">Age, gender, religion, caste and neighbourhood are never used.</p>
          </div>
        </section>
      </div>

      <section id="owners" className="scroll-mt-16 bg-[#0d1230] py-20 text-white dark:bg-[#070a1e]">
        <div className="mx-auto grid max-w-[1320px] items-center gap-14 px-4 sm:px-8 lg:grid-cols-2">
          <div>
            <div className="text-[11.5px] font-semibold uppercase tracking-[.06em] text-[#a3a8c9]">For owners</div>
            <h2 className="mb-4 mt-2 font-display text-[38px] font-bold leading-tight tracking-[-.025em]">Rent lands in your bank. Repairs, leases and tenants in one place.</h2>
            <ul className="my-4 flex flex-col">
              {["Tenants pay your UPI ID directly: HomeLedger never holds your rent", "Applicants ranked by HomeTrust, with consent", "Tenant repair bills credited only after you approve"].map((x) => (
                <li key={x} className="flex items-center gap-2.5 py-2"><CheckIcon className="size-4 text-teal" /> {x}</li>
              ))}
            </ul>
            <ButtonLink href={`${OWNER_APP_URL}/register`} external>List your property free</ButtonLink>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {FOR_OWNERS.map((t) => (
              <div key={t.k} className="rounded-2xl border border-[#262d5c] bg-[#161c44] p-6">
                <b className="block">{t.k}</b>
                <span className="text-sm text-[#a3a8c9]">{t.v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-4 py-9 text-[13px] text-muted-foreground sm:px-8">
          <Logo />
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="border-t border-line-soft py-3 first-of-type:border-t-0">
      <b>{k}</b>
      <div className="text-muted-foreground">{v}</div>
    </div>
  );
}

/** Newest rent listings; hidden if the API is down or there are none. */
async function LatestListings() {
  const latest = await serverGet<Paginated<ListingDTO>>("/listings?kind=RENT&pageSize=6", 0);
  if (!latest.ok || latest.data.items.length === 0) return null;
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Fresh this week</Eyebrow>
          <h2 className="mt-2 font-display text-[38px] font-bold leading-tight tracking-[-.025em]">Newly listed for rent</h2>
        </div>
        <Link href="/search" className="inline-flex items-center gap-1 font-semibold text-primary">See all homes <ArrowRightIcon className="size-3.5" /></Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5">
        {latest.data.items.map((l) => <ListingCard key={l.id} l={l} />)}
      </div>
    </section>
  );
}
