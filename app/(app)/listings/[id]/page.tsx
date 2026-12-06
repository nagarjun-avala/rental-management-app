import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatINR, label, type ListingDTO } from "@/contracts";
import { Avatar, Bar, Panel, PanelTitle, Page, SampleTag } from "@/components/common";
import { serverGet } from "@/lib/server-api";
import { EnquiryBox } from "./EnquiryBox";
import { ReportListing } from "./ReportListing";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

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

const longDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default async function ListingPage({ params }: Props) {
  const l = await load((await params).id);
  const p = l.property;
  const photos = p.photos;
  const facts: [string, string][] = [
    ["Bedrooms", String(p.bedrooms)],
    ["Bathrooms", String(p.bathrooms)],
    ["Area", p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sq ft` : "—"],
    ["Furnishing", label(p.furnishing)],
    ["Floor", p.floor != null ? (p.totalFloors ? `${p.floor} of ${p.totalFloors}` : String(p.floor)) : "—"],
    l.kind === "RENT" ? ["Minimum lease", `${l.minLeaseMonths} months`] : ["Type", label(p.type)],
  ];
  if (l.kind === "RENT") facts.push(["Preferred tenants", label(l.preferredTenants ?? "ANY")], ["Pets", l.petsAllowed ? "Allowed" : "Not allowed"]);

  return (
    <Page>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild className="font-semibold text-accent-foreground">
              <Link href={`/search?kind=${l.kind}&city=${encodeURIComponent(p.city)}`}>Search results</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>{p.locality}</BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{l.title}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[1.7_1_600px] flex-col gap-6">
          <div className="flex flex-wrap gap-3">
            {photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photos[0].url} alt={`${l.title}, photo 1`} className="max-h-[340px] min-w-0 flex-[2_1_380px] rounded-2xl object-cover" />
            ) : (
              <svg viewBox="0 0 600 340" className="h-auto max-h-[340px] w-full min-w-0 flex-[2_1_380px] rounded-2xl bg-accent" role="img" aria-label="Illustration of the building">
                <rect x="90" y="70" width="150" height="270" fill="var(--primary)" opacity=".9" />
                <rect x="270" y="130" width="120" height="210" fill="var(--accent-foreground)" opacity=".5" />
                <rect x="420" y="40" width="100" height="300" fill="var(--primary)" opacity=".55" />
                <rect x="0" y="322" width="600" height="18" fill="var(--accent-foreground)" opacity=".6" />
              </svg>
            )}
            <div className="flex min-w-0 flex-[1_1_140px] flex-col gap-3">
              {[1, 2].map((i) =>
                photos[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={photos[i].url} alt={`${l.title}, photo ${i + 1}`} className="min-h-[100px] flex-1 rounded-2xl object-cover" />
                ) : (
                  <div key={i} className="flex min-h-[100px] flex-1 items-center justify-center rounded-2xl bg-muted text-sm text-muted-foreground">
                    {i === 2 && photos.length > 3 ? `+${photos.length - 3} photos` : photos.length ? "" : i === 1 ? "No photos yet" : ""}
                  </div>
                ),
              )}
            </div>
          </div>

          <Panel className="gap-[18px]">
            <div>
              <h1 className="mb-1 font-display text-[30px] font-bold leading-tight">{l.title}</h1>
              <div className="text-muted-foreground">
                {p.locality}, {p.city} · {l.kind === "RENT" ? "Available" : "Possession"} from {longDate(l.availableFrom)}
                {l.status !== "ACTIVE" && <b className="text-bad-fg"> · No longer available</b>}
              </div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
              {facts.map(([k, v]) => (
                <div key={k} className="rounded-xl bg-background px-3.5 py-3">
                  <div className="text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{k}</div>
                  <div className="font-semibold">{v}</div>
                </div>
              ))}
            </div>
            {l.description && <p className="max-w-[70ch] whitespace-pre-line">{l.description}</p>}
            {p.amenities.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {p.amenities.map((a) => <span key={a} className="rounded-full bg-muted px-3 py-1.5 text-sm">{a}</span>)}
              </div>
            )}
          </Panel>

          {l.houseRules.length > 0 && (
            <Panel className="gap-3">
              <PanelTitle sub="Set by the owner. They become part of your lease.">House rules</PanelTitle>
              {l.houseRules.map((r) => <div key={r} className="border-t py-3">{r}</div>)}
            </Panel>
          )}

          {l.kind === "RENT" && (
            <Panel className="gap-3">
              <PanelTitle action={<SampleTag phase={3} />} sub="These are the owner's terms. They are part of your lease.">How maintenance works here</PanelTitle>
              {[
                ["Ticket response", "The owner replies to every ticket within 24 hours, and within 4 hours when it is marked urgent."],
                ["Repairs you pay for", "Repairs up to 30% of one month's rent per lease are credited against your next rent once the owner approves the bill."],
                ["Deposit return", "Returned within 15 days of move-out, with a list of any deductions."],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-wrap gap-3.5 border-t py-3">
                  <div className="flex-[0_0_150px] font-semibold">{k}</div>
                  <div className="min-w-0 flex-1">{v}</div>
                </div>
              ))}
            </Panel>
          )}
        </div>

        <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
          <Panel className="gap-4">
            {l.kind === "RENT" ? (
              <>
                <div className="tabular font-display text-[38px] font-bold leading-none">
                  {formatINR(l.rentPaise ?? 0)}<span className="text-base font-medium text-muted-foreground"> /month</span>
                </div>
                <div className="flex justify-between text-muted-foreground"><span>Security deposit</span><span className="tabular text-foreground">{formatINR(l.depositPaise ?? 0)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Maintenance</span><span className="tabular text-foreground">{l.maintenancePaise ? `${formatINR(l.maintenancePaise)}/month` : "Included"}</span></div>
              </>
            ) : (
              <>
                <div className="tabular font-display text-[38px] font-bold leading-none">{formatINR(l.salePricePaise ?? 0)}</div>
                <div className="text-muted-foreground">{l.priceNegotiable ? "Price is negotiable" : "Fixed price"}</div>
              </>
            )}
            {l.kind === "RENT" && (
              <div className="flex flex-col gap-2.5 rounded-xl bg-accent px-4 py-3.5 text-accent-foreground">
                <div className="font-semibold">Score matching is coming</div>
                <div className="relative h-2.5 rounded-[5px] bg-card">
                  <div className="absolute left-0 top-0 h-2.5 w-0 rounded-[5px] bg-primary" />
                </div>
                <div className="text-[13px]">From Phase 4 you&apos;ll see your HomeTrust score next to this owner&apos;s minimum before you apply.</div>
              </div>
            )}
            {l.status === "ACTIVE" ? <EnquiryBox listingId={l.id} kind={l.kind} /> : <p className="text-sm text-muted-foreground">This home is no longer available.</p>}
            {l.status === "ACTIVE" && <ReportListing listingId={l.id} />}
          </Panel>

          <Panel className="gap-3.5 p-6">
            <div className="flex items-center gap-3.5">
              <Avatar name={l.owner.name} size={48} tone="tint" />
              <div className="flex-1"><div className="font-semibold">{l.owner.name}</div><div className="text-sm text-muted-foreground">Owner</div></div>
              <div className="text-right"><div className="font-display text-[26px] font-bold leading-none text-muted-foreground">—</div><div className="text-xs font-semibold text-muted-foreground">Score in Phase 4</div></div>
            </div>
            <div className="flex items-center justify-between"><span className="text-sm font-semibold">Owner score breakdown</span><SampleTag phase={4} /></div>
            {[["Maintenance response", 84], ["Listing honesty", 91], ["Deposit return", 88]].map(([n, v]) => <Bar key={n} name={n} value={v as number} />)}
          </Panel>
        </aside>
      </div>
    </Page>
  );
}
