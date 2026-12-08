"use client";
import type { ScoreDTO } from "@/contracts";
import { Bar, Empty, Gauge } from "@/components/common";
import { cn } from "@/lib/utils";
import { useMyScore } from "@/lib/scores";

const bandTone: Record<string, string> = {
  Excellent: "bg-good-bg text-good-fg",
  Good: "bg-good-bg text-good-fg",
  Fair: "bg-warn-bg text-warn-fg",
  Rebuilding: "bg-bad-bg text-bad-fg",
};

export function BandPill({ band, className }: { band: string; className?: string }) {
  return <div className={cn("rounded-full px-3 py-1 text-xs font-semibold", bandTone[band] ?? "bg-muted", className)}>{band}</div>;
}

/** "+12 in the last 3 months · confidence high" */
export function scoreSubline(s: ScoreDTO) {
  const parts: string[] = [];
  if (s.change3m != null && s.change3m !== 0) parts.push(`${s.change3m > 0 ? "+" : "−"}${Math.abs(s.change3m)} in the last 3 months`);
  parts.push(s.lowConfidence ? "Building history" : `confidence ${s.confidence >= 0.75 ? "high" : "medium"}`);
  return parts.join(" · ");
}

/** Gauge + category bars block used on the tenant dashboard. */
export function ScoreSummary() {
  const q = useMyScore();
  if (!q.data) return <Empty>{q.isError ? "Your score couldn't load right now." : "Loading your score…"}</Empty>;
  const s = q.data;
  return (
    <div className="flex flex-wrap items-center gap-7">
      <div className="flex flex-[0_0_220px] flex-col items-center gap-1">
        <Gauge score={s.score} />
        <BandPill band={s.band} />
        <div className="text-center text-sm text-muted-foreground">{scoreSubline(s)}</div>
      </div>
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-[11px]">
        {s.categories.map((c) => (
          <Bar key={c.category} name={c.ready ? c.label : <span className="text-muted-foreground">{c.label} <span className="text-xs">(Phase {c.readyInPhase})</span></span>} weight={`${c.weightPct}%`} value={c.value} tone={c.value < 60 ? "warn" : "primary"} />
        ))}
      </div>
    </div>
  );
}
