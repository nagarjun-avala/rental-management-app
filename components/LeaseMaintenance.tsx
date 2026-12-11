"use client";
/** Tenant lease page, Phase 3: repair credit, inspections and the deposit settlement. */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatINR, maintenanceLabel, type DepositSettlementDTO, type LeaseDTO } from "@/contracts";
import { Callout, ErrorText, Panel, PanelTitle, Pill, Row } from "@/components/common";
import { DisputeLink, EscalateButton, InspectionPanel } from "@/components/maintenance";
import { fmtDate } from "@/components/billing";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { pct, useCredit, useDeposit } from "@/lib/maintenance";
import { LinesSkeleton } from "@/components/loading";

export function CreditPanel({ lease }: { lease: LeaseDTO }) {
  const q = useCredit(lease.id);
  const c = q.data;
  return (
    <Panel className="gap-1">
      <PanelTitle sub="Approved repairs you paid for come off your rent">Repair credit</PanelTitle>
      {!c ? <LinesSkeleton lines={3} /> : (
        <>
          <Row k="Left to use" v={<b>{formatINR(c.remainingPaise)}</b>} />
          <Row k="Next rent reduced by" v={formatINR(c.nextInvoiceCreditPaise)} />
          <Row k="Limit per invoice" v={`${formatINR(c.capPaise)} (${pct(c.capBps)} of rent)`} />
          <Row k="Used so far" v={formatINR(c.appliedPaise)} />
          {c.settledPaise > 0 && <Row k="Returned with deposit" v={formatINR(c.settledPaise)} />}
          <Row k="Owner replies to tickets" v={`within ${lease.ackHoursUrgent} h if urgent, ${lease.ackHoursNormal} h otherwise`} />
          {c.credits.length > 0 && (
            <div className="mt-2 flex flex-col gap-2 border-t pt-3">
              {c.credits.map((x) => (
                <div key={x.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0"><div className="font-medium">{x.memo}</div><div className="text-muted-foreground">{x.invoices.map((i) => `${i.number} −${formatINR(i.amountPaise)}`).join(" · ") || "Not used yet"}</div></div>
                  <div className="tabular shrink-0 text-right">{formatINR(x.amountPaise)}{x.remainingPaise > 0 && <div className="text-xs text-muted-foreground">{formatINR(x.remainingPaise)} left</div>}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

function DepositPanel({ lease }: { lease: LeaseDTO }) {
  const qc = useQueryClient();
  const q = useDeposit(lease.id);
  const accept = useMutation({
    mutationFn: () => api<DepositSettlementDTO>(`/leases/${lease.id}/deposit/accept`, { method: "POST" }),
    onSuccess: (d) => { qc.setQueryData(["deposit", lease.id], d); qc.invalidateQueries({ queryKey: ["credit"] }); },
  });
  const d = q.data;
  if (!d) return null;
  return (
    <Panel className="gap-3">
      <PanelTitle sub={d.dueBy ? `Due back by ${fmtDate(d.dueBy)}` : undefined} action={d.status && <Pill tone={d.status === "REFUNDED" ? "good" : d.status === "DISPUTED" ? "bad" : "warn"}>{maintenanceLabel(d.status)}</Pill>}>Deposit refund</PanelTitle>
      {!d.exists ? (
        <Callout tone="muted">Your owner proposes the refund after move-out. You&apos;ll see any deductions here and can accept or dispute them. Unused repair credit ({formatINR(d.creditsPaise)}) is added to the refund.</Callout>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <Row k="Deposit paid" v={formatINR(d.depositPaise)} />
            {d.deductions.map((x, n) => <Row key={n} k={`${maintenanceLabel(x.category)}: ${x.label}`} v={<span className="text-bad-fg">−{formatINR(x.amountPaise)}</span>} />)}
            {d.status !== "PROPOSED" && d.deductionsPaise !== d.deductions.reduce((s, x) => s + x.amountPaise, 0) && <Row k="Deductions after HomeLedger's decision" v={<span className="text-bad-fg">−{formatINR(d.deductionsPaise)}</span>} />}
            {d.creditsPaise > 0 && <Row k="Unused repair credit" v={`+${formatINR(d.creditsPaise)}`} />}
            <Row k="Refund to you" v={<b className="text-lg">{formatINR(d.refundPaise)}</b>} strong />
          </div>
          {d.deductions.some((x) => x.category === "UNPAID_RENT") && (
            <Callout tone="muted">{d.rentSettledPaise > 0 ? `${formatINR(d.rentSettledPaise)} of your deposit paid your unpaid rent invoices, so that rent won't be charged again.` : "Unpaid rent deductions pay your open rent invoices when you accept, so that rent won't be charged again."}</Callout>
          )}
          {d.overdue && <Callout>The refund is late. You can ask HomeLedger to step in.</Callout>}
          {d.status === "REFUNDED" && <Callout>Your owner recorded the refund on {fmtDate(d.refundedAt!)}{d.refundReference ? ` (ref ${d.refundReference})` : ""}.</Callout>}
          <ErrorText error={accept.error} />
          <div className="flex flex-wrap items-center gap-2.5">
            {d.status === "PROPOSED" && <Button disabled={accept.isPending} onClick={() => accept.mutate()}>Accept {formatINR(d.refundPaise)}</Button>}
            {d.status === "PROPOSED" && d.deductionsPaise > 0 && <EscalateButton kind="DEPOSIT_DEDUCTION" subjectId={d.id!} variant="destructive-outline" onDone={() => qc.invalidateQueries({ queryKey: ["deposit", lease.id] })}>Dispute deductions</EscalateButton>}
            {d.disputeId && <DisputeLink id={d.disputeId} />}
          </div>
        </>
      )}
    </Panel>
  );
}

export function LeaseMaintenance({ lease }: { lease: LeaseDTO }) {
  const live = ["ACTIVE", "NOTICE", "ENDED"].includes(lease.status);
  if (!live) return null;
  const leaving = lease.status === "NOTICE" || lease.status === "ENDED";
  return (
    <>
      <CreditPanel lease={lease} />
      <Panel className="gap-3">
        <PanelTitle sub="Record the condition of each room with photos. You and your owner both sign.">Move-in inspection</PanelTitle>
        <InspectionPanel leaseId={lease.id} kind="MOVE_IN" editable />
      </Panel>
      {leaving && (
        <Panel className="gap-3">
          <PanelTitle sub="Compared with move-in when the deposit is settled">Move-out inspection</PanelTitle>
          <InspectionPanel leaseId={lease.id} kind="MOVE_OUT" editable />
        </Panel>
      )}
      {leaving && <DepositPanel lease={lease} />}
    </>
  );
}
