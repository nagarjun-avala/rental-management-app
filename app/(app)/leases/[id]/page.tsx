"use client";
import { use } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LeaseDTO } from "@/contracts";
import { LeaseDetails, NoticeForm } from "@/components/LeaseDetails";
import { LeaseMaintenance } from "@/components/LeaseMaintenance";
import { ButtonLink, Callout, Panel, ErrorText, Page, PageLoading } from "@/components/common";
import { AgreementButton, ReceiptsPanel } from "@/components/trust";
import Link from "next/link";
import { isUpcoming } from "@/lib/leases";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";

function LeasePage({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["lease", id], queryFn: () => api<LeaseDTO>(`/leases/${id}`) });
  const act = useMutation({
    mutationFn: ({ action, body }: { action: string; body?: unknown }) => api<LeaseDTO>(`/leases/${id}/${action}`, { method: "POST", json: body }),
    onSuccess: (l) => {
      qc.setQueryData(["lease", id], l);
      qc.invalidateQueries({ queryKey: ["leases"] });
      // The other half of a renewal changes too.
      qc.invalidateQueries({ queryKey: ["lease"] });
    },
  });

  if (q.isLoading) return <PageLoading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const l = q.data!;

  return (
    <Page>
      <LeaseDetails lease={l} />
      <ErrorText error={act.error} />
      {l.renewedFromId && (
        <Callout tone="muted">
          This renews <Link href={`/leases/${l.renewedFromId}`} className="font-semibold text-primary">your earlier lease</Link>.{l.depositCarried || l.status === "PENDING_TENANT" ? " A deposit you've already paid carries over, so only an increase is billed." : ""}
        </Callout>
      )}
      {l.renewal && (
        <Callout className="flex flex-wrap items-center justify-between gap-3">
          <span>{l.renewal.status === "PENDING_TENANT" ? `${l.owner.name} has offered to renew this lease.` : "You've renewed. The new lease takes over after this one ends."}</span>
          <ButtonLink href={`/leases/${l.renewal.id}`} variant="outline">{l.renewal.status === "PENDING_TENANT" ? "Review renewal" : "Open renewal"}</ButtonLink>
        </Callout>
      )}
      {l.status === "PENDING_TENANT" && (
        <Panel className="border-primary">
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">{l.owner.name} is waiting for your answer</h2>
          <p className="text-muted-foreground">By accepting, you agree to the terms above. Rent is due from the lease start date.</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" disabled={act.isPending} onClick={() => act.mutate({ action: "accept" })}>Accept lease</Button>
            <Button variant="destructive-outline" disabled={act.isPending} onClick={() => act.mutate({ action: "decline" })}>Decline</Button>
          </div>
        </Panel>
      )}
      {l.status === "ACTIVE" && !l.renewed && !isUpcoming(l) && (
        <Panel>
          <div>
            <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Moving out?</h2>
            <p className="text-muted-foreground">Give at least {l.noticePeriodDays} days&apos; notice.</p>
          </div>
          <NoticeForm lease={l} pending={act.isPending} onSubmit={(body) => act.mutate({ action: "notice", body })} />
        </Panel>
      )}
      {["ACTIVE", "NOTICE", "ENDED"].includes(l.status) && (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Documents</h2>
              <p className="text-[13.5px] text-muted-foreground">Your rental agreement, made from the terms you accepted.</p>
            </div>
            <AgreementButton leaseId={l.id} />
          </div>
          <ReceiptsPanel leaseId={l.id} />
        </Panel>
      )}
      <LeaseMaintenance lease={l} />
    </Page>
  );
}

export default function Page_({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <LeasePage id={id} />
    </RequireAuth>
  );
}
