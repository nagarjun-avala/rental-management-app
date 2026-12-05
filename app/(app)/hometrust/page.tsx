"use client";
import { Panel, Gauge, Page, PageTitle, SampleTag, scoreBand } from "@/components/common";
import { cn } from "@/lib/utils";
import { RequireAuth } from "@/lib/auth";
import { DEMO_EVENTS, DEMO_SCORE, DEMO_SCORE_HISTORY, TENANT_CATEGORIES } from "@/lib/demo";

function History() {
  const { months, vals } = DEMO_SCORE_HISTORY;
  const px = (i: number) => 60 + i * (676 / 11);
  const py = (v: number) => 200 - (v - 725) * (180 / 75);
  const pts = vals.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ");
  const last = vals[vals.length - 1]!;
  return (
    <svg viewBox="0 0 760 240" className="h-auto w-full" role="img" aria-label={`Line chart of score rising from ${vals[0]} to ${last}`}>
      {[[20, 800], [80, 775], [140, 750], [200, 725]].map(([y, v]) => (
        <g key={y}>
          <line x1="48" y1={y} x2="748" y2={y} stroke="var(--border)" />
          <text x="40" y={y! + 4} textAnchor="end" fontSize="12" fill="var(--muted-foreground)">{v}</text>
        </g>
      ))}
      <polyline points={pts} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={px(11)} cy={py(last)} r="6" fill="var(--primary)" stroke="var(--card)" strokeWidth="3" />
      <text x={px(11)} y={py(last) - 14} textAnchor="end" fontSize="13" fontWeight="600" fill="var(--foreground)">{last}</text>
      {months.map((m, i) => <text key={m} x={px(i)} y="228" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">{m}</text>)}
    </svg>
  );
}

function Score() {
  return (
    <Page>
      <PageTitle title="Your HomeTrust score" sub="Built from your rent, repairs, tenancies and ratings. It updates after every event." action={<SampleTag phase={4} />} />
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[0_1_340px] items-center gap-2">
          <Gauge score={DEMO_SCORE} width={260} />
          <div className="rounded-full bg-accent px-3.5 py-1 font-semibold text-accent-foreground">{scoreBand(DEMO_SCORE)}</div>
          <div className="text-center text-sm text-muted-foreground">+12 in 3 months · Confidence high<br />Bands: 300-499 Rebuilding, 500-649 Fair, 650-749 Good, 750-900 Excellent</div>
          <div className="mt-2 w-full border-t pt-3 text-sm text-muted-foreground">Owners see this score and its breakdown only when you apply to their home.</div>
        </Panel>
        <Panel className="flex-[1_1_560px] gap-3.5">
          <h2 className="font-display text-xl font-bold">Score over the last 12 months</h2>
          <History />
        </Panel>
      </div>
      <Panel className="gap-[18px]">
        <h2 className="font-display text-xl font-bold">What counts, category by category</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-4">
          {TENANT_CATEGORIES.map((c) => (
            <div key={c.name} className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-background px-[18px] py-4">
              <div className="flex justify-between gap-2"><span className="font-semibold">{c.name} <span className="font-normal text-muted-foreground">· {c.weight}</span></span><span className="tabular font-bold">{c.val}</span></div>
              <div className="h-2 rounded bg-muted"><div className={cn("h-2 rounded", c.val < 75 ? "bg-warn-fg" : "bg-primary")} style={{ width: `${c.val}%` }} /></div>
              <div className="text-[13px] text-muted-foreground">{c.signals}</div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1_1_480px] gap-1">
          <h2 className="mb-2.5 font-display text-xl font-bold">Recent events</h2>
          {DEMO_EVENTS.map((e) => (
            <div key={e.title} className="flex items-center gap-3.5 border-t py-3">
              <span className={cn("tabular flex-[0_0_52px] rounded-lg py-1 text-center font-bold", e.up ? "bg-accent text-accent-foreground" : "bg-warn-bg text-warn-fg")}>{e.pts}</span>
              <div className="min-w-0"><div className="font-semibold">{e.title}</div><div className="text-[13px] text-muted-foreground">{e.meta}</div></div>
            </div>
          ))}
        </Panel>
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-6">
          <Panel className="gap-2.5">
            <h2 className="font-display text-xl font-bold">How to raise it</h2>
            <div className="border-t py-2.5"><b>Pay on time, always.</b> Payment reliability carries 30% of the score.</div>
            <div className="border-t py-2.5"><b>Keep tenancies long.</b> Renewing your lease helps tenancy stability most.</div>
            <div className="border-t py-2.5"><b>Verify your income.</b> Adding a salary slip updates affordability straight away.</div>
          </Panel>
          <section className="flex flex-col gap-1.5 rounded-2xl bg-accent px-7 py-6 text-accent-foreground">
            <h2 className="font-display text-lg font-bold">Fair by design</h2>
            <div className="text-sm">Age, gender, religion, caste and neighbourhood are never used. If an event is wrong, you can contest it and the score is recalculated.</div>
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
