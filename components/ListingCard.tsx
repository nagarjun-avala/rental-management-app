import Link from "next/link";
import { BedDoubleIcon, MapPinIcon, RulerIcon, StarIcon } from "lucide-react";
import { formatINR, label, type ListingDTO } from "@/contracts";
import { BuildingArt } from "@/components/common";
import { HomeRatingBadge } from "@/components/reviews";

/**
 * Listing card (Midnight "Find a home"). Real photo when there is one, building illustration otherwise.
 * Reviews: the home's own rating from past tenants, and the owner's rating, when the API sends them (search).
 */
export function ListingCard({ l, surface = "surface" }: { l: ListingDTO; surface?: "surface" | "bg" }) {
  const photo = l.property.photos[0]?.url;
  const p = l.property;
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-card ${surface === "bg" ? "bg-background" : "bg-card"}`}>
      <Link href={`/listings/${l.id}`} className="relative block" tabIndex={-1} aria-hidden="true">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="block aspect-[16/10] w-full object-cover" loading="lazy" />
        ) : (
          <BuildingArt seed={l.id} className="aspect-[16/10]" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-xs font-semibold text-[#0d1230] dark:bg-[#0d1230]/85 dark:text-[#e8eafb]">{label(p.furnishing)}</span>
      </Link>
      <div className="flex flex-1 flex-col px-[18px] pb-[18px] pt-4">
        <Link href={`/listings/${l.id}`} className="text-[16.5px] font-bold leading-snug tracking-[-.02em] hover:text-accent-foreground">{l.title}</Link>
        <div className="mb-2.5 mt-1 flex items-center gap-1 text-[13.5px] text-muted-foreground"><MapPinIcon className="size-3.5 shrink-0" />{p.locality}, {p.city}</div>
        <div className="flex gap-3.5 text-[13px] text-foreground/80">
          <span className="flex items-center gap-1.5"><BedDoubleIcon className="size-3.5" />{p.bedrooms} BHK</span>
          {p.areaSqft ? <span className="flex items-center gap-1.5"><RulerIcon className="size-3.5" />{p.areaSqft.toLocaleString("en-IN")} sq ft</span> : null}
        </div>
        {l.homeRating && (
          <div className="mt-2.5 flex items-center gap-2">
            <HomeRatingBadge rating={l.homeRating} />
            {l.homeRating.count > 0 && <span className="text-[12px] text-muted-foreground">from past tenants</span>}
          </div>
        )}
        <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-line-soft pt-3.5">
          <div className="tabular text-xl font-bold">
            {l.kind === "RENT" ? (
              <>
                {formatINR(l.rentPaise ?? 0)}
                <span className="text-sm font-medium text-muted-foreground"> /month</span>
              </>
            ) : (
              formatINR(l.salePricePaise ?? 0)
            )}
          </div>
          {l.ownerRating?.average != null && l.ownerRating.count > 0 ? (
            <span className="flex items-center gap-1 text-[12.5px] font-semibold text-accent-foreground" title={`Owner rated ${l.ownerRating.average.toFixed(1)} by ${l.ownerRating.count} tenants`}>
              <StarIcon className="size-3.5 fill-current" /> Owner {l.ownerRating.average.toFixed(1)}
            </span>
          ) : (
            <span className="text-[12.5px] text-muted-foreground">
              {l.kind === "RENT" ? `Deposit ${formatINR(l.depositPaise ?? 0)}` : l.priceNegotiable ? "Negotiable" : "Fixed price"}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
