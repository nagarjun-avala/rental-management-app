"use client";
import { useRouter } from "next/navigation";

const SORTS = [
  ["newest", "Newest"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["available_soonest", "Available soonest"],
] as const;

export function SortSelect({ params }: { params: Record<string, string> }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 rounded-[10px] border border-line bg-surface px-4 font-semibold">
      <span className="text-muted">Sort:</span>
      <select
        aria-label="Sort results"
        className="min-h-11 bg-transparent font-semibold focus:outline-none"
        value={params.sort ?? "newest"}
        onChange={(e) => {
          const q = new URLSearchParams({ ...params, sort: e.target.value });
          q.delete("page");
          router.push(`/search?${q}`);
        }}
      >
        {SORTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}
