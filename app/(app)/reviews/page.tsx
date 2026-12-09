"use client";
import { CheckIcon, LockIcon } from "lucide-react";
import { Empty, Loading, Page, PageTitle, Panel, PanelTitle } from "@/components/common";
import { PendingReviewRow, RatingLine, ReviewCard } from "@/components/trust";
import { RequireAuth } from "@/lib/auth";
import { useMyReviews } from "@/lib/trust";

/** Phase 5: two-way ratings. Double-blind: a rating opens once both sides rate, or the window closes. */
function Reviews() {
  const q = useMyReviews();
  const d = q.data;
  return (
    <Page narrow>
      <PageTitle
        eyebrow="Reviews"
        title="Ratings"
        sub="After a tenancy ends, and after each repair, you and the other side rate each other. Ratings stay sealed until you both rate, or the window closes, so nobody rates in reply."
        action={d ? <RatingLine average={d.summary.average} count={d.summary.count} empty="No ratings received yet" /> : undefined}
      />
      {q.isLoading || !d ? (
        <Loading />
      ) : (
        <>
          <Panel>
            <PanelTitle sub="Rate within the window: 30 days after a lease ends, 14 days after a repair is confirmed">To rate</PanelTitle>
            {d.pending.length ? d.pending.map((p) => <PendingReviewRow key={`${p.kind}-${p.ticketId ?? p.leaseId}`} item={p} />) : <Empty>Nothing to rate right now.</Empty>}
          </Panel>
          <Panel className="card-feature gap-3.5">
            <PanelTitle>Who can see your ratings</PanelTitle>
            {[
              [true, "Owners you have leased from", "Including past leases and a new lease you're signing"],
              [true, "Owners you enquire with", "Only while that enquiry is open. If the owner declines it or it closes, they can't see them any more."],
              [false, "Everyone else", "Other owners, other tenants and the public see nothing, not even your stars"],
            ].map(([yes, t, s]) => (
              <div key={String(t)} className="flex items-start gap-3">
                {yes ? <CheckIcon className="mt-0.5 size-4 shrink-0 text-good-fg" /> : <LockIcon className="mt-0.5 size-4 shrink-0 text-bad-fg" />}
                <div>
                  <div className="font-semibold">{t}</div>
                  <div className="text-[13px] text-muted-foreground">{s}</div>
                </div>
              </div>
            ))}
            <p className="text-[12.5px] text-muted-foreground">Ratings you give an owner, and the home, are public to all tenants. Your HomeTrust score is shared separately, only when you tick &quot;share my score&quot; on an enquiry.</p>
          </Panel>
          <Panel>
            <PanelTitle sub="Ratings count toward your HomeTrust score. Ratings from people with a higher score count more.">Ratings you received</PanelTitle>
            {d.received.length ? d.received.map((r) => <ReviewCard key={r.id} review={r} perspective="received" canReport />) : <Empty>No ratings yet. They show here once they open.</Empty>}
          </Panel>
          <Panel>
            <PanelTitle>Ratings you gave</PanelTitle>
            {d.given.length ? d.given.map((r) => <ReviewCard key={r.id} review={r} perspective="given" />) : <Empty>You haven&apos;t rated anyone yet.</Empty>}
          </Panel>
        </>
      )}
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Reviews />
    </RequireAuth>
  );
}
