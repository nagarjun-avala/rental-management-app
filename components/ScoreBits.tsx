import { DEMO_SCORE, TENANT_CATEGORIES } from "@/lib/demo";
import { Bar, Gauge, scoreBand } from "@/components/common";

/** Gauge + category bars block used on the tenant dashboard (sample data until Phase 4). */
export function ScoreSummary() {
  return (
    <div className="flex flex-wrap items-center gap-7">
      <div className="flex flex-[0_0_220px] flex-col items-center gap-1">
        <Gauge score={DEMO_SCORE} />
        <div className="rounded-full bg-good-bg px-3 py-1 text-xs font-semibold text-good-fg">{scoreBand(DEMO_SCORE)}</div>
        <div className="text-sm text-muted-foreground">+12 in the last 3 months</div>
      </div>
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-[11px]">
        {TENANT_CATEGORIES.map((c) => <Bar key={c.name} name={c.name} weight={c.weight} value={c.val} />)}
      </div>
    </div>
  );
}
