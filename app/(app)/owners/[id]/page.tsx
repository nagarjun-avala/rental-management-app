import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { RatingSummaryDTO, TrustBadgesDTO } from "@/contracts";
import { Avatar, Empty, Page, PageTitle, Panel, PanelTitle } from "@/components/common";
import { CategoryAverages, distributionOf, RatingSummary, ReviewItem, VisibilityNote } from "@/components/reviews";
import { Badges } from "@/components/trust";
import { serverGet } from "@/lib/server-api";

type Props = { params: Promise<{ id: string }> };

export const instant = false;

/** An owner's ratings and comments. D5.2 (2026-12-09): public to every tenant, so this is a server-rendered public page. */
async function load(id: string) {
  const [r, t] = await Promise.all([
    serverGet<RatingSummaryDTO>(`/users/${encodeURIComponent(id)}/reviews`, 0),
    serverGet<TrustBadgesDTO>(`/users/${encodeURIComponent(id)}/trust`, 0),
  ]);
  if (!r.ok || r.data.role !== "OWNER") notFound();
  return { reviews: r.data, badges: t.ok ? t.data.badges : [] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { reviews } = await load((await params).id);
  return { title: `${reviews.name} · owner reviews` };
}

export default async function OwnerProfilePage({ params }: Props) {
  const { reviews: d, badges } = await load((await params).id);
  const first = d.name.split(" ")[0];
  const tenancy = d.items.filter((r) => r.kind === "TENANCY");
  return (
    <Page>
      <PageTitle
        eyebrow={<><Link href="/search" className="hover:text-foreground">Find a home</Link> / <span className="text-accent-foreground">Owner</span></>}
        title={
          <span className="flex items-center gap-3.5">
            <Avatar name={d.name} size={48} />
            {d.name}
          </span>
        }
        sub={<Badges badges={badges} empty={<span>Owner on HomeLedger</span>} />}
      />
      <VisibilityNote kind="public" title="Owner ratings and comments are visible to every tenant">
        Ratings come only from tenants who held a lease with {first}, or whose repair ticket {first} closed. They open once both sides rate, or when the rating window ends.
      </VisibilityNote>
      {d.count === 0 ? (
        <Panel><Empty>{first} has no ratings from tenants yet.</Empty></Panel>
      ) : (
        <>
          <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.35fr]">
            <Panel className="card-feature justify-center">
              <RatingSummary average={d.average} count={d.count} who={d.count === 1 ? "rating from a tenant" : "ratings from tenants"} distribution={distributionOf(d.items.map((r) => r.rating))} />
            </Panel>
            <Panel className="gap-4">
              <PanelTitle sub="Average of each rating category, from tenancy ratings">What tenants rate</PanelTitle>
              {d.questions.length ? <CategoryAverages items={d.questions} /> : <Empty>No category ratings yet.</Empty>}
            </Panel>
          </div>
          <Panel className="gap-2">
            <PanelTitle sub={`${tenancy.length} from leases · ${d.items.length - tenancy.length} from repairs`}>Comments from tenants</PanelTitle>
            {d.items.map((r) => (
              <ReviewItem key={r.id} review={r} meta={r.kind === "TENANCY" ? `Tenant · ${r.property.title}` : `Repair ticket · ${r.subject}`} />
            ))}
          </Panel>
        </>
      )}
    </Page>
  );
}
