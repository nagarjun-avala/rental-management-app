import { Suspense } from "react";
import Link from "next/link";
import type { ListingDTO, Paginated } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { ThemeToggle } from "@/components/theme";
import { Gauge, Loading, Logo } from "@/components/ui";
import { OWNER_APP_URL } from "@/lib/links";
import { serverGet } from "@/lib/server-api";
import { OWNER_CATEGORIES, TENANT_CATEGORIES } from "@/lib/demo";

const FOR_TENANTS = [
  { k: "Find a home to rent or buy", v: "Filters show the owner's minimum score next to yours, so you know before you apply." },
  { k: "Pay rent in one tap", v: "UPI, card or autopay, with receipts you can use as HRA proof." },
  { k: "Raise a ticket, or fix it yourself", v: "Pay for a small repair, upload the bill, and the approved amount comes off your next rent." },
  { k: "Build a score you can carry", v: "On-time rent and careful tenancies raise your score for every future home." },
];
const FOR_OWNERS = [
  { k: "List properties in minutes", v: "Set rent, deposit, house rules and a minimum tenant score for each home." },
  { k: "Collect rent automatically", v: "Invoices, reminders, late fees and receipts are created for you." },
  { k: "Run maintenance in one queue", v: "Assign vendors, track response times and approve tenant-paid repairs." },
  { k: "See who you are renting to", v: "Every applicant arrives with a score and a category breakdown." },
];

async function LatestListings() {
  const latest = await serverGet<Paginated<ListingDTO>>("/listings?kind=RENT&pageSize=3", 0);
  if (!latest.ok || latest.data.items.length === 0) return null;

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-[34px] font-bold leading-tight">Newly listed for rent</h2>
        <Link href="/search" className="font-semibold text-tintfg">See all homes</Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
        {latest.data.items.map((l) => <ListingCard key={l.id} l={l} />)}
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="text-base leading-[1.55]">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-4 px-4 py-3.5 sm:px-8">
          <Logo />
          <nav aria-label="Main" className="flex flex-auto flex-wrap gap-1.5">
            {[["#tenants", "For tenants"], ["#owners", "For owners"], ["#score", "HomeTrust score"], ["/search", "Find a home"]].map(([h, t]) => (
              <Link key={h} href={h} className="rounded-lg px-3.5 py-2 font-medium text-muted hover:text-fg">{t}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link href="/login" className="rounded-[10px] px-4 py-2.5 font-semibold">Sign in</Link>
            <Link href="/register" className="rounded-[10px] bg-primary px-5 py-[11px] font-semibold text-onprimary">Get started</Link>
          </div>
        </div>
      </header>

      <div className="bg-tint">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-12 px-4 py-[72px] sm:px-8">
          <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-6">
            <div className="text-[13px] font-semibold uppercase tracking-[.1em] text-tintfg">Rent, repairs and reputation in one place</div>
            <h1 className="font-display text-[clamp(38px,5vw,60px)] font-bold leading-[1.05] text-tintfg [text-wrap:balance]">
              Rent a home, or let one, with a score that follows you
            </h1>
            <p className="max-w-[52ch] text-lg">
              Owners list homes, collect rent and manage repairs. Tenants search, pay and fix things, and get credit on their rent for repairs they pay for. Every action builds a HomeTrust score both sides can see.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="rounded-xl bg-primary px-[26px] py-[15px] font-semibold text-onprimary">I am a tenant</Link>
              <a href={`${OWNER_APP_URL}/register`} className="rounded-xl border-2 border-primary px-[26px] py-[14px] font-semibold text-tintfg">I am an owner</a>
            </div>
          </div>
          <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-4">
            <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-surface p-6">
              <Gauge score={782} width={170} scale={false} />
              <div className="flex-[1_1_160px]">
                <div className="font-semibold">HomeTrust score</div>
                <div className="text-sm text-muted">Excellent · +12 in 3 months</div>
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-3 rounded-2xl border border-line bg-surface px-6 py-5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Rent due 5 Dec</div>
                <div className="tabular font-display text-[28px] font-bold">₹28,500</div>
              </div>
              <div className="self-center rounded-[10px] bg-tint px-3 py-2 text-sm text-tintfg">₹1,500 repair credit applied</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1280px] flex-col gap-16 px-4 pb-14 pt-16 sm:px-8">
        <div className="flex flex-wrap gap-6">
          {[["tenants", "For tenants", FOR_TENANTS], ["owners", "For owners", FOR_OWNERS]].map(([id, title, items]) => (
            <section key={id as string} id={id as string} className="flex min-w-0 flex-[1_1_440px] flex-col gap-3.5 rounded-2xl border border-line bg-surface p-8">
              <h2 className="font-display text-[26px] font-bold">{title as string}</h2>
              {(items as typeof FOR_TENANTS).map((t) => (
                <div key={t.k} className="border-t border-line py-3">
                  <b>{t.k}</b>
                  <div className="text-muted">{t.v}</div>
                </div>
              ))}
            </section>
          ))}
        </div>

        <Suspense fallback={<section className="flex flex-col gap-5">
          <h2 className="font-display text-[34px] font-bold leading-tight">Newly listed for rent</h2>
          <Loading />
        </section>}>
          <LatestListings />
        </Suspense>

        <section id="score" className="flex flex-col gap-7">
          <div className="max-w-[70ch]">
            <h2 className="mb-2 font-display text-[34px] font-bold leading-tight">One score, from seven things that matter</h2>
            <p className="text-muted">
              The score runs from 300 to 900 and is recalculated after every payment, ticket, repair and review. Recent history counts more than old history, and new users start from a neutral position instead of a low one.
            </p>
          </div>
          <div className="flex flex-wrap gap-6">
            {[["Tenant score", TENANT_CATEGORIES], ["Owner score", OWNER_CATEGORIES]].map(([t, cats]) => (
              <div key={t as string} className="min-w-0 flex-[1_1_380px] rounded-2xl border border-line bg-surface p-7">
                <div className="mb-2.5 font-bold">{t as string}</div>
                {(cats as { name: string; weight: string }[]).map((c) => (
                  <div key={c.name} className="flex justify-between border-t border-line py-2 text-[15px]">
                    <span>{c.name}</span>
                    <span className="tabular text-muted">{c.weight}</span>
                  </div>
                ))}
              </div>
            ))}
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-2xl bg-tint p-7 text-tintfg">
              <div className="text-lg font-bold">A low score is a conversation, not a wall</div>
              <div>Owners can set a minimum score per home. Tenants below it see what to improve and can offer a guarantor or a higher deposit.</div>
              <div>Age, gender, religion, caste and neighbourhood are never used.</div>
            </div>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-5 rounded-[20px] bg-primary p-10 text-onprimary">
          <div className="flex-[1_1_360px]">
            <h2 className="mb-1 font-display text-[30px] font-bold leading-tight">Start with your first home or your first listing</h2>
            <div>It takes about five minutes. You verify your ID, and your score starts building from day one.</div>
          </div>
          <Link href="/register" className="rounded-xl bg-surface px-7 py-[15px] font-semibold text-fg">Create an account</Link>
        </section>
      </div>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-8 py-6 text-sm text-muted">HomeLedger · Terms · Privacy · How the score works</div>
      </footer>
    </div>
  );
}
