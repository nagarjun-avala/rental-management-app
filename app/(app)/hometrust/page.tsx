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
      <polygon points={`${px(0)},200 ${pts} ${px(11)},200`} fill="var(--primary)" opacity=".1" />
      <polyline points={pts} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {vals.map((v, i) => <circle key={i} cx={px(i)} cy={py(v)} r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2.5" />)}
      <text x={px(11)} y={py(last) - 14} textAnchor="end" fontSize="13" fontWeight="600" fill="var(--foreground)">{last}</text>
      {months.map((m, i) => <text key={m} x={px(i)} y="228" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">{m}</text>)}
    </svg>
  );
}

function Score() {
  return (
    <Page>
      <PageTitle eyebrow="HomeTrust" title="Your HomeTrust score" sub="A 300–900 score built from how you rent. Owners see it when you apply." action={<SampleTag phase={4} />} />
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="card-feature flex-[0_1_460px] items-center gap-2 text-center">
          <Gauge score={DEMO_SCORE} width={280} />
          <div className="rounded-full bg-good-bg px-3 py-1 text-xs font-semibold text-good-fg">{scoreBand(DEMO_SCORE)}</div>
          <div className="text-[13px] text-muted-foreground">+12 in the last 3 months · confidence high</div>
          <div className="mt-2 text-[15px] text-white/85">Owners see this score and its breakdown only when you apply to their home.</div>
          <div className="mt-3 grid w-full grid-cols-4 gap-1.5">
            {[["Rebuilding", "300–499", 300, 499], ["Fair", "500–649", 500, 649], ["Good", "650–749", 650, 749], ["Excellent", "750–900", 750, 900]].map(([n, r, lo, hi]) => {
              const on = DEMO_SCORE >= (lo as number) && DEMO_SCORE <= (hi as number);
              return (
                <div key={n as string} className={cn("rounded-[10px] px-1.5 py-2.5 text-xs", on ? "bg-teal text-[#0d1230]" : "bg-white/16")}>
                  <b className="block text-[13px]">{n}</b>
                  <span className={on ? "" : "text-white/70"}>{r}</span>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel className="flex-[1_1_560px] gap-3.5">
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Score over 12 months</h2>
          <History />
        </Panel>
      </div>
      <Panel className="gap-[18px]">
        <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">What counts, category by category</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-4">
          {TENANT_CATEGORIES.map((c) => (
            <div key={c.name} className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-muted/60 px-[18px] py-4">
              <div className="flex justify-between gap-2"><span className="font-semibold">{c.name} <span className="font-normal text-muted-foreground">· {c.weight}</span></span><span className="tabular font-bold">{c.val}</span></div>
              <div className="h-2 rounded bg-muted"><div className={cn("h-2 rounded", c.val < 75 ? "bg-warn-fg" : "bg-primary")} style={{ width: `${c.val}%` }} /></div>
              <div className="text-[13px] text-muted-foreground">{c.signals}</div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1_1_480px] gap-1">
          <h2 className="mb-2.5 font-display text-[16.5px] font-bold tracking-[-.02em]">Recent events</h2>
          {DEMO_EVENTS.map((e) => (
            <div key={e.title} className="flex items-center gap-3.5 border-t py-3">
              <span className={cn("tabular flex-[0_0_52px] rounded-lg py-1 text-center font-bold", e.up ? "bg-accent text-accent-foreground" : "bg-warn-bg text-warn-fg")}>{e.pts}</span>
              <div className="min-w-0"><div className="font-semibold">{e.title}</div><div className="text-[13px] text-muted-foreground">{e.meta}</div></div>
            </div>
          ))}
        </Panel>
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-6">
          <Panel className="gap-2.5">
            <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">How to raise it</h2>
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
