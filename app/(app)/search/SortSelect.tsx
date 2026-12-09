"use client";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const SORTS = [
  ["newest", "Newest"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["available_soonest", "Available soonest"],
  ["rating", "Top rated"],
] as const;

export function SortSelect({ params }: { params: Record<string, string> }) {
  const router = useRouter();
  return (
    <Select
      value={params.sort ?? "newest"}
      onValueChange={(sort) => {
        const q = new URLSearchParams({ ...params, sort });
        q.delete("page");
        router.push(`/search?${q}`);
      }}
    >
      <SelectTrigger aria-label="Sort results" className="bg-card px-4 font-semibold">
        <span className="text-muted-foreground">Sort:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {SORTS.map(([v, t]) => <SelectItem key={v} value={v}>{t}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
