"use client";
import Link from "next/link";
import { use, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import { maintenanceLabel, type TicketDTO } from "@/contracts";
import { Callout, ErrorText, Page, PageTitle, Panel, PanelTitle, Row, PageLoading } from "@/components/common";
import { CommentBox, EscalateButton, SlaLine, TicketPhotos, TicketStatusPill, TicketSteps, TicketThread, UrgencyPill, isOpenTicket } from "@/components/maintenance";
import { Button } from "@/components/ui/button";
import { RatingPrompts } from "@/components/trust";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { fmtWhen, useTicket } from "@/lib/maintenance";

function TicketView({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useTicket(id);
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"reopen" | "cancel" | null>(null);
  const act = useMutation({
    mutationFn: ({ action, body }: { action: string; body?: unknown }) => api<TicketDTO>(`/tickets/${id}/${action}`, { method: "POST", json: body ?? {} }),
    onSuccess: (t) => {
      qc.setQueryData(["ticket", id], t);
      qc.invalidateQueries({ queryKey: ["tickets"] });
      setMode(null);
      setReason("");
    },
  });
  if (q.isLoading) return <PageLoading />;
  if (q.error || !q.data) return <Page><ErrorText error={q.error} /></Page>;
  const t = q.data;
  const closed = t.status === "CONFIRMED" || t.status === "CANCELLED";
  return (
    <Page>
      <Link href="/maintenance" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeftIcon className="size-4" /> Maintenance</Link>
      <PageTitle eyebrow={`${t.number} · ${maintenanceLabel(t.category)}`} title={t.title} sub={<SlaLine t={t} />} action={<><UrgencyPill u={t.urgency} /><TicketStatusPill s={t.status} /></>} />

      {t.status === "FIXED" && (
        <Panel className="border-primary">
          <PanelTitle sub={`If nothing happens, it closes itself ${t.reopenUntil ? `on ${fmtWhen(t.reopenUntil)}` : "in 7 days"}.`}>{t.owner.name} marked this fixed. Is it?</PanelTitle>
          {mode === "reopen" ? (
            <div className="flex flex-col gap-2">
              <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What's still wrong?" aria-label="Reason" />
              <div className="flex gap-2.5"><Button variant="destructive-outline" disabled={reason.trim().length < 3 || act.isPending} onClick={() => act.mutate({ action: "reopen", body: { reason } })}>Reopen ticket</Button><Button variant="ghost" onClick={() => setMode(null)}>Back</Button></div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <Button size="lg" disabled={act.isPending} onClick={() => act.mutate({ action: "confirm" })}>Yes, it&apos;s fixed</Button>
              <Button size="lg" variant="outline" onClick={() => setMode("reopen")}>No, reopen it</Button>
            </div>
          )}
        </Panel>
      )}
      <ErrorText error={act.error} />
      {t.status === "CONFIRMED" && <RatingPrompts ticketId={t.id} />}

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-6">
          <Panel><TicketSteps t={t} /></Panel>
          <Panel className="gap-4">
            <PanelTitle sub="Messages between you and your owner">Conversation</PanelTitle>
            <TicketThread t={t} />
            <CommentBox ticketId={t.id} disabled={closed} />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
          <Panel className="gap-1">
            <PanelTitle>Details</PanelTitle>
            <Row k="Home" v={t.property.title} />
            <Row k="Owner" v={t.owner.name} />
            {t.vendor && <Row k="Vendor" v={`${t.vendor.name} (${t.vendor.trade})${t.vendor.phone ? ` · ${t.vendor.phone}` : ""}`} />}
            {t.scheduledAt && <Row k="Visit" v={fmtWhen(t.scheduledAt)} />}
            <Row k="Respond by" v={fmtWhen(t.ackDueAt)} />
            <Row k="Fix by" v={fmtWhen(t.resolveDueAt)} />
            {t.description && <p className="mt-2 whitespace-pre-wrap border-t pt-3 text-sm">{t.description}</p>}
          </Panel>
          <Panel className="gap-3">
            <PanelTitle>Photos</PanelTitle>
            <TicketPhotos t={t} canAdd={!closed} />
          </Panel>
          {isOpenTicket(t) && (
            <Panel className="gap-3">
              <PanelTitle>Something wrong?</PanelTitle>
              {(t.ackBreached || t.resolveBreached) && <Callout>Your owner missed the response time. You can ask HomeLedger to step in.</Callout>}
              <div className="flex flex-wrap gap-2.5">
                <EscalateButton kind="TICKET" subjectId={t.id}>Ask HomeLedger</EscalateButton>
                {(t.status === "OPEN" || t.status === "ACKNOWLEDGED") && mode !== "cancel" && <Button variant="ghost" onClick={() => setMode("cancel")}>Cancel ticket</Button>}
              </div>
              {mode === "cancel" && (
                <div className="flex flex-col gap-2">
                  <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why cancel? e.g. fixed it myself" aria-label="Reason" />
                  <div className="flex gap-2.5"><Button variant="destructive-outline" disabled={reason.trim().length < 3 || act.isPending} onClick={() => act.mutate({ action: "cancel", body: { reason } })}>Cancel ticket</Button><Button variant="ghost" onClick={() => setMode(null)}>Back</Button></div>
                </div>
              )}
            </Panel>
          )}
        </div>
      </div>
    </Page>
  );
}

export default function Page_({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <TicketView id={id} />
    </RequireAuth>
  );
}
