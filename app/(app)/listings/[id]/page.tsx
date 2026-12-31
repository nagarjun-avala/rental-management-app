import type { Metadata } from "next";
import { AreaMap } from "@/components/map";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatINR, label, type HomeReviewsDTO, type ListingDTO } from "@/contracts";
import { ArrowRightIcon, BedDoubleIcon, Building2Icon, CalendarIcon, CheckIcon, GlobeIcon, MapPinIcon, RulerIcon, SofaIcon } from "lucide-react";
import { Avatar, ButtonLink, BuildingArt, Empty, Panel, PanelTitle, Page, PageTitle, Row } from "@/components/common";
import { CategoryAverages, HomeRatingBadge, RatingSummary, ReviewItem } from "@/components/reviews";
import { Badges, RatingLine } from "@/components/trust";
import { serverGet } from "@/lib/server-api";
import { EnquiryBox, ScoreMatch } from "./EnquiryBox";
import { ReportListing } from "./ReportListing";

type Props = { params: Promise<{ id: string }> };

export const instant = false;

async function load(id: string) {
  const r = await serverGet<ListingDTO>(`/listings/${encodeURIComponent(id)}`, 0);
  if (!r.ok) notFound();
  return r.data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await load((await params).id);
  const price = l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/month` : formatINR(l.salePricePaise ?? 0);
  return {
    title: l.title,
    description: `${l.property.bedrooms} BHK ${label(l.property.type).toLowerCase()} in ${l.property.locality}, ${l.property.city}. ${price}.`,
    openGraph: { images: l.property.photos[0]?.url ? [l.property.photos[0].url] : [] },
  };
}

const shortDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const pctOf = (bps: number) => `${bps / 100}%`;

export default async function ListingPage({ params }: Props) {
  const id = (await params).id;
  const [l, rv] = await Promise.all([load(id), serverGet<HomeReviewsDTO>(`/listings/${encodeURIComponent(id)}/reviews`, 0)]);
  const reviews = rv.ok ? rv.data : null;
  const p = l.property;
  const photos = p.photos;

  const factCards: { icon: React.ReactNode; title: string; sub: string }[] = [
    { icon: <BedDoubleIcon />, title: `${p.bedrooms} BHK`, sub: `${p.bathrooms} ${p.bathrooms === 1 ? "bathroom" : "bathrooms"}` },
    { icon: <RulerIcon />, title: p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sq ft` : "—", sub: "Area" },
    { icon: <SofaIcon />, title: label(p.furnishing), sub: label(p.type) },
    { icon: <Building2Icon />, title: p.floor != null ? (p.totalFloors ? `${p.floor} of ${p.totalFloors} floors` : `Floor ${p.floor}`) : "—", sub: "Floor" },
    { icon: <CalendarIcon />, title: `From ${shortDate(l.availableFrom)}`, sub: l.kind === "RENT" ? "Available" : "Possession" },
  ];
  const terms: [string, string][] =
    l.kind === "RENT"
      ? [["Minimum lease", `${l.minLeaseMonths} months`], ["Preferred tenants", label(l.preferredTenants ?? "ANY")], ["Pets", l.petsAllowed ? "Allowed" : "Not allowed"]]
      : [["Type", label(p.type)]];
  const tile = (i: number, cls: string) =>
    photos[i] ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img key={i} src={photos[i].url} alt={`${l.title}, photo ${i + 1}`} className={`size-full rounded-xl object-cover ${cls}`} />
    ) : (
      <BuildingArt key={i} seed={`${l.id}-${i}`} className={`h-full rounded-xl ${cls}`} />
    );

  return (
    <Page>
      <PageTitle
        eyebrow={<><Link href={`/search?kind=${l.kind}&city=${encodeURIComponent(p.city)}`} className="hover:text-foreground">Find a home</Link> / <span className="text-accent-foreground">{p.locality}</span></>}
        title={l.title}
        sub={
          <span className="inline-flex items-center gap-1.5">
            <MapPinIcon className="size-4 shrink-0" />
            {p.locality}, {p.city}
            {l.publishedAt && <> · Listed {shortDate(l.publishedAt)}</>}
            {l.homeRating && <> · <HomeRatingBadge rating={l.homeRating} /></>}
            {l.status !== "ACTIVE" && <b className="text-bad-fg"> · No longer available</b>}
          </span>
        }
      />

      <div className="grid h-[260px] grid-cols-[2fr_1fr] gap-2.5 sm:h-[410px] md:grid-cols-[2fr_1fr_1fr] md:grid-rows-2">
        <div className="relative md:row-span-2">{tile(0, "")}</div>
        <div className="relative hidden md:block">{tile(1, "")}</div>
        <div className="relative hidden md:block">{tile(2, "")}</div>
        <div className="relative hidden md:block">{tile(3, "")}</div>
        <div className="relative">
          {tile(4, "")}
          {photos.length > 5 && <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-xs font-semibold text-[#0d1230]">+{photos.length - 5} photos</span>}
          {photos.length === 0 && <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-xs font-semibold text-[#0d1230]">No photos yet</span>}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {factCards.map((f) => (
              <div key={f.sub} className="flex flex-col gap-1 rounded-2xl border bg-card p-4 shadow-card">
                <span className="mb-1.5 text-primary [&_svg]:size-[18px]">{f.icon}</span>
                <b className="font-bold leading-snug">{f.title}</b>
                <span className="text-[12.5px] text-muted-foreground">{f.sub}</span>
              </div>
            ))}
          </div>

          <Panel>
            <PanelTitle>About this home</PanelTitle>
            {l.description && <p className="max-w-[70ch] whitespace-pre-line">{l.description}</p>}
            <div className="grid gap-x-8 sm:grid-cols-2">
              {terms.map(([k, v]) => <Row key={k} k={k} v={v} />)}
            </div>
          </Panel>

          {p.amenities.length > 0 && (
            <Panel>
              <PanelTitle>Amenities</PanelTitle>
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                {p.amenities.map((a) => <span key={a} className="flex items-center gap-2"><CheckIcon className="size-4 text-good-fg" />{a}</span>)}
              </div>
            </Panel>
          )}

          {p.latitude != null && p.longitude != null && (
            <Panel className="gap-3">
              <PanelTitle sub="The circle shows the area. The owner shares the exact address once you're in touch.">Where it is</PanelTitle>
              <AreaMap latitude={p.latitude} longitude={p.longitude} />
            </Panel>
          )}

          {l.houseRules.length > 0 && (
            <Panel className="gap-3">
              <PanelTitle sub="Set by the owner. They become part of your lease.">House rules</PanelTitle>
              {l.houseRules.map((r) => <div key={r} className="border-t border-line-soft py-3 first-of-type:border-t-0">{r}</div>)}
            </Panel>
          )}

          {reviews && (
            <Panel id="reviews" className="gap-4">
              <PanelTitle
                sub="Only tenants who held a lease here can review the home. Reviews open after the lease ends."
                action={<span className="inline-flex items-center gap-1.5 rounded-full bg-info-bg px-3 py-1 text-[12.5px] font-semibold text-info-fg"><GlobeIcon className="size-3.5" /> Visible to all tenants</span>}
              >
                Reviews of this home
              </PanelTitle>
              {reviews.count > 0 ? (
                <>
                  <RatingSummary average={reviews.average} count={reviews.count} who={reviews.count === 1 ? "review from a past tenant" : "reviews from past tenants"} distribution={reviews.distribution} />
                  {reviews.questions.length > 0 && <div className="border-t border-line-soft pt-4"><CategoryAverages items={reviews.questions} /></div>}
                </>
              ) : (
                <Empty>No reviews yet. This home&apos;s rating shows here once a past tenant rates it.</Empty>
              )}
              {reviews.items.length > 0 && (
                <div className="border-t border-line-soft pt-2">
                  {reviews.items.map((r) => (
                    <ReviewItem key={r.id} review={r} stars={r.homeRating ?? r.rating} meta={`Past tenant · verified lease`} />
                  ))}
                </div>
              )}
            </Panel>
          )}

          {l.kind === "RENT" && (
            <Panel className="gap-3">
              <PanelTitle sub="How tickets, repairs and the deposit work on HomeLedger. Your lease shows the exact response times.">How maintenance works here</PanelTitle>
              {[
                ["Ticket response", "Owners reply within 4 hours to urgent tickets (no water, no power, gas, locks) and within 48 hours to normal ones, unless your lease promises faster. Missed times are flagged and count in the owner's HomeTrust score."],
                ["Repairs you pay for", `Upload the bill; once the owner approves it (or doesn't answer in 7 days) it comes off your rent, up to ${pctOf(l.repairCreditCapBps ?? 3000)} of a month's rent per invoice. The rest carries forward.`],
                ["Deposit return", "Due back within 30 days of move-out, with any deductions listed. You can accept them or ask HomeLedger to decide."],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-wrap gap-3.5 border-t border-line-soft py-3">
                  <div className="flex-[0_0_150px] font-semibold">{k}</div>
                  <div className="min-w-0 flex-1">{v}</div>
                </div>
              ))}
            </Panel>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[88px]">
          <Panel className="card-feature gap-4">
            {l.kind === "RENT" ? (
              <>
                <div className="tabular font-display text-[52px] font-bold leading-none tracking-[-.03em]">
                  {formatINR(l.rentPaise ?? 0)}<span className="text-base font-medium text-muted-foreground">/month</span>
                </div>
                <div>
                  <Row k="Maintenance" v={l.maintenancePaise ? `${formatINR(l.maintenancePaise)} /month` : "Included"} />
                  <Row k="Security deposit" v={formatINR(l.depositPaise ?? 0)} />
                  <Row k="Minimum lease" v={`${l.minLeaseMonths} months`} />
                </div>
                <ScoreMatch minScore={l.minScore} />
              </>
            ) : (
              <>
                <div className="tabular font-display text-[44px] font-bold leading-none tracking-[-.03em]">{formatINR(l.salePricePaise ?? 0)}</div>
                <div className="text-muted-foreground">{l.priceNegotiable ? "Price is negotiable" : "Fixed price"}</div>
              </>
            )}
            {l.status === "ACTIVE" ? <EnquiryBox listingId={l.id} kind={l.kind} minScore={l.minScore} /> : <p className="text-sm text-muted-foreground">This home is no longer available.</p>}
            {l.status === "ACTIVE" && <ReportListing listingId={l.id} />}
          </Panel>

          <Panel className="gap-3.5">
            <PanelTitle>Owner</PanelTitle>
            <div className="flex items-center gap-3.5">
              <Avatar name={l.owner.name} size={48} />
              <div className="flex-1">
                <div className="font-bold">{l.owner.name}</div>
                <div className="text-[13px] text-muted-foreground">{l.ownerScore ? `Owner · HomeTrust ${l.ownerScore.band}${l.ownerScore.lowConfidence ? " · building history" : ""}` : "Owner · no HomeTrust score yet"}</div>
              </div>
              {l.ownerScore && <div className="text-right"><div className="font-display text-[34px] font-bold leading-none">{l.ownerScore.score}</div><div className="text-[12px] text-muted-foreground">of 900</div></div>}
            </div>
            {l.ownerTrust && (
              <div className="flex flex-col gap-2">
                {l.ownerTrust.rating && <RatingLine average={l.ownerTrust.rating.average} count={l.ownerTrust.rating.count} empty="No tenant ratings yet" />}
                <Badges badges={l.ownerTrust.badges} />
              </div>
            )}
            <ButtonLink variant="outline" href={`/owners/${l.owner.id}`}>See owner profile and reviews <ArrowRightIcon /></ButtonLink>
            <div className="text-[13px] text-muted-foreground">An owner&apos;s score comes from how fast they answer repair tickets, review repair bills and return deposits, and whether their listings are accurate.</div>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}
