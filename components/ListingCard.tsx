import Link from "next/link";
import { formatINR, label, type ListingDTO } from "@/contracts";
import { BuildingArt, Pill } from "@/components/common";

/** Listing card from the "Find a home" design. Real photo when there is one, building illustration otherwise. */
export function ListingCard({ l, surface = "surface" }: { l: ListingDTO; surface?: "surface" | "bg" }) {
  const photo = l.property.photos[0]?.url;
  const p = l.property;
  return (
    <article className={`min-w-0 overflow-hidden rounded-[14px] border ${surface === "bg" ? "bg-background" : "bg-card"}`}>
      <Link href={`/listings/${l.id}`} className="block" tabIndex={-1} aria-hidden="true">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="block h-[130px] w-full object-cover" loading="lazy" />
        ) : (
          <BuildingArt seed={l.id} />
        )}
      </Link>
      <div className="flex flex-col gap-1.5 p-4">
        <Link href={`/listings/${l.id}`} className="font-semibold hover:text-accent-foreground">{l.title}</Link>
        <div className="text-sm text-muted-foreground">
          {p.locality}, {p.city} · {p.bedrooms} BHK{p.areaSqft ? ` · ${p.areaSqft.toLocaleString("en-IN")} sq ft` : ""}
        </div>
        <div className="tabular mt-1 font-display text-[22px] font-bold">
          {l.kind === "RENT" ? (
            <>
              {formatINR(l.rentPaise ?? 0)}
              <span className="text-sm font-medium text-muted-foreground"> /month</span>
            </>
          ) : (
            formatINR(l.salePricePaise ?? 0)
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Pill tone="good">{label(p.furnishing)}</Pill>
          <span className="text-[13px] text-muted-foreground">
            {l.kind === "RENT" ? `Deposit ${formatINR(l.depositPaise ?? 0)}` : l.priceNegotiable ? "Negotiable" : "Fixed price"}
          </span>
        </div>
      </div>
    </article>
  );
}
