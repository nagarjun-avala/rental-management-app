"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ScoreAppealDTO, ScoreEventDTO, ScoreHistoryDTO } from "@/contracts";
import { Empty, ErrorText, Gauge, LoadingRows, Page, PageTitle, Panel, Pill } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import { BandPill, scoreSubline } from "@/components/ScoreBits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { fmtScoreDate, impactLabel, useMyAppeals, useMyScore, useScoreEvents, useScoreHistory } from "@/lib/scores";
import { cn } from "@/lib/utils";

const BANDS = [["Rebuilding", "300–499", 300, 499], ["Fair", "500–649", 500, 649], ["Good", "650–749", 650, 749], ["Excellent", "750–900", 750, 900]] as const;

function History({ h }: { h: ScoreHistoryDTO }) {
  const pts = h.points.map((p, i) => ({ ...p, i })).filter((p): p is { month: string; score: number; i: number } => p.score != null);
  if (pts.length < 2) return <Empty>Your history builds up month by month. Come back after your next rent payment.</Empty>;
  const lo = Math.max(300, Math.floor((Math.min(...pts.map((p) => p.score)) - 15) / 25) * 25);
  const hi = Math.min(900, Math.ceil((Math.max(...pts.map((p) => p.score)) + 15) / 25) * 25);
  const px = (i: number) => 60 + i * (676 / 11);
  const py = (v: number) => 200 - ((v - lo) * 180) / (hi - lo);
  const line = pts.map((p) => `${px(p.i).toFixed(1)},${py(p.score).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1]!;
  const ticks = [0, 1, 2, 3].map((k) => Math.round(hi - ((hi - lo) * k) / 3));
  const month = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleString("en-IN", { month: "short", timeZone: "UTC" });
  return (
    <svg viewBox="0 0 760 240" className="h-auto w-full" role="img" aria-label={`Line chart of your score over 12 months, from ${pts[0]!.score} to ${last.score}`}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1="48" y1={py(v)} x2="748" y2={py(v)} stroke="var(--border)" />
          <text x="40" y={py(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted-foreground)">{v}</text>
        </g>
      ))}
      <polygon points={`${px(pts[0]!.i)},200 ${line} ${px(last.i)},200`} fill="var(--primary)" opacity=".1" />
      <polyline points={line} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p) => <circle key={p.month} cx={px(p.i)} cy={py(p.score)} r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2.5" />)}
      <text x={px(last.i)} y={py(last.score) - 14} textAnchor="end" fontSize="13" fontWeight="600" fill="var(--foreground)">{last.score}</text>
      {h.points.map((p, i) => <text key={p.month} x={px(i)} y="228" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">{month(p.month)}</text>)}
    </svg>
  );
}

function ContestButton({ e }: { e: ScoreEventDTO }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const go = useMutation({
    mutationFn: (statement: string) => api<ScoreAppealDTO>("/scores/appeals", { method: "POST", json: { eventId: e.id, statement } }),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["score"] });
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" size="sm">Contest</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Contest this event</DialogTitle>
          <DialogDescription>
            &ldquo;{e.reason}&rdquo; ({fmtScoreDate(e.occurredAt)}). A HomeLedger reviewer checks the records. If you&apos;re right, the event stops counting and your score is recalculated.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(ev: FormEvent<HTMLFormElement>) => {
            ev.preventDefault();
            go.mutate(String(new FormData(ev.currentTarget).get("statement") ?? ""));
          }}
        >
          <Textarea name="statement" rows={5} required minLength={20} placeholder="What's wrong with it? Mention dates, amounts or references (at least 20 characters)." aria-label="Why this event is wrong" />
          <ErrorText error={go.error} />
          <DialogFooter><Button type="submit" disabled={go.isPending}>Send for review</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const appealTone = { OPEN: "warn", UPHELD: "good", REJECTED: "muted" } as const;
const appealLabel = { OPEN: "Under review", UPHELD: "Upheld", REJECTED: "Not upheld" } as const;

function EventRow({ e }: { e: ScoreEventDTO }) {
  const voided = !!e.voidedAt;
  const up = e.impact >= 0;
  return (
    <div className="flex items-center gap-3.5 border-t py-3">
      <span className={cn("tabular flex-[0_0_52px] rounded-lg py-1 text-center font-bold", voided ? "bg-muted text-muted-foreground line-through" : up ? "bg-accent text-accent-foreground" : "bg-warn-bg text-warn-fg")}>
        {voided ? "0" : impactLabel(e.impact)}
      </span>
      <div className="min-w-0 flex-1">
        <div className={cn("font-semibold", voided && "text-muted-foreground line-through")}>{e.reason}</div>
        <div className="text-[13px] text-muted-foreground">
          {fmtScoreDate(e.occurredAt)} · {e.categoryLabel}
          {voided && e.voidReason ? ` · No longer counts: ${e.voidReason}` : ""}
        </div>
      </div>
      {e.appeal ? (
        <Pill tone={appealTone[e.appeal.status]}>{appealLabel[e.appeal.status]}</Pill>
      ) : (
        !voided && e.category !== "SERIOUS" && e.outcome < 1 && <ContestButton e={e} />
      )}
    </div>
  );
}

function Score() {
  const score = useMyScore();
  const history = useScoreHistory();
  const events = useScoreEvents(30);
  const appeals = useMyAppeals();
  const s = score.data;
  if (!s) {
    return (
      <Page>
        <PageTitle eyebrow="HomeTrust" title="Your HomeTrust score" />
        {score.isError ? <ErrorText error={score.error} /> : <Empty>Working out your score…</Empty>}
      </Page>
    );
  }
  const weak = s.categories.filter((c) => c.ready && (c.value < 60 || c.events === 0)).sort((a, b) => b.weightPct - a.weightPct).slice(0, 3);
  const tips = weak.length ? weak : s.categories.filter((c) => c.ready).sort((a, b) => b.weightPct - a.weightPct).slice(0, 2);
  const open = (appeals.data?.items ?? []).filter((a) => a.status === "OPEN");

  return (
    <Page>
      <PageTitle eyebrow="HomeTrust" title="Your HomeTrust score" sub="A 300–900 score built from how you rent. Owners see it only when you choose to share it with them." />
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="card-feature flex-[0_1_460px] items-center gap-2 text-center">
          <Gauge score={s.score} width={280} />
          <BandPill band={s.band} />
          <div className="text-[13px] text-white/75">{scoreSubline(s)}</div>
          {s.lowConfidence && <div className="mt-1 text-[13px] text-white/80">We have little history for you yet, so your score sits near the middle. Each rent payment adds to it.</div>}
          <div className="mt-2 text-[15px] text-white/85">You decide who sees it: tick &ldquo;Share my HomeTrust score&rdquo; when you enquire about a home. You can stop sharing any time.</div>
          <div className="mt-3 grid w-full grid-cols-4 gap-1.5">
            {BANDS.map(([n, r, lo, hi]) => {
              const on = s.score >= lo && s.score <= hi;
              return (
                <div key={n} className={cn("rounded-[10px] px-1.5 py-2.5 text-xs", on ? "bg-teal text-[#0d1230]" : "bg-white/16")}>
                  <b className="block text-[13px]">{n}</b>
                  <span className={on ? "" : "text-white/70"}>{r}</span>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel className="flex-[1_1_560px] gap-3.5">
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Score over 12 months</h2>
          {history.data ? <History h={history.data} /> : history.isError ? <Empty>Your score history couldn&apos;t load right now.</Empty> : <Skeleton className="h-48 w-full rounded-xl" />}
        </Panel>
      </div>
      <Panel className="gap-[18px]">
        <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">What counts, category by category</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-4">
          {s.categories.map((c) => (
            <div key={c.category} className={cn("flex min-w-0 flex-col gap-1.5 rounded-xl bg-muted/60 px-[18px] py-4", !c.ready && "opacity-70")}>
              <div className="flex justify-between gap-2"><span className="font-semibold">{c.label} <span className="font-normal text-muted-foreground">· {c.weightPct}%</span></span><span className="tabular font-bold">{c.value}</span></div>
              <div className="h-2 rounded bg-muted"><div className={cn("h-2 rounded", c.value < 60 ? "bg-warn-fg" : "bg-primary")} style={{ width: `${c.value}%` }} /></div>
              <div className="text-[13px] text-muted-foreground">
                {!c.ready ? `Arrives in Phase ${c.readyInPhase}. Until then it sits at the neutral 60.` : c.events ? `${c.events} ${c.events === 1 ? "event" : "events"} so far.${c.value < 60 ? ` ${c.tip}` : ""}` : `Nothing yet, so it sits at the neutral 60. ${c.tip}`}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1_1_480px] gap-1">
          <h2 className="mb-1 font-display text-[16.5px] font-bold tracking-[-.02em]">Recent events</h2>
          <div className="mb-2 text-[13px] text-muted-foreground">Each number is what that event adds to or takes off your score today. Older events count less: their weight halves every 12 months.</div>
          {events.data?.items.length ? events.data.items.map((e) => <EventRow key={e.id} e={e} />) : events.isLoading ? <LoadingRows /> : <Empty>No events yet. Your first rent payment will show here.</Empty>}
        </Panel>
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-6">
          <Panel className="gap-2.5">
            <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">How to raise it</h2>
            {tips.map((c) => <div key={c.category} className="border-t py-2.5"><b>{c.label}.</b> {c.tip}</div>)}
          </Panel>
          {open.length > 0 && (
            <Panel className="gap-2.5">
              <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Under review</h2>
              {open.map((a) => (
                <div key={a.id} className="border-t py-2.5 text-sm"><b>{a.no}</b> · {a.event.reason}<div className="text-muted-foreground">Sent {fmtScoreDate(a.createdAt)}. We&apos;ll notify you when it&apos;s decided.</div></div>
              ))}
            </Panel>
          )}
          <section className="flex flex-col gap-1.5 rounded-2xl bg-accent px-7 py-6 text-accent-foreground">
            <h2 className="font-display text-lg font-bold">Fair by design</h2>
            <div className="text-sm">Age, gender, religion, caste and neighbourhood are never used. If an event is wrong, contest it and the score is recalculated. HomeTrust is only used for renting: it&apos;s never sold or shared with lenders.</div>
            <div className="text-xs opacity-80">Model {s.modelVersion}</div>
          </section>
        </div>
      </div>
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Score />
    </RequireAuth>
  );
}
