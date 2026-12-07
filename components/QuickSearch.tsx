"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SearchIcon } from "lucide-react";
import { rupeesToPaise } from "@/contracts";
import { Segmented } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect } from "@/components/form-select";
import { cn } from "@/lib/utils";

/** Rent/Buy + city + budget + bedrooms, jumping to Find a home. Used on the landing hero and the dashboard. */
export function QuickSearch({ className }: { className?: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<"RENT" | "SALE">("RENT");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const q = new URLSearchParams({ kind });
    const city = String(f.get("city") ?? "").trim();
    if (city) q.set("city", city);
    const max = Number(f.get("max"));
    if (max > 0) q.set("maxPrice", String(rupeesToPaise(max)));
    const beds = String(f.get("beds") ?? "");
    if (beds) q.set("minBedrooms", beds);
    router.push(`/search?${q}`);
  }
  return (
    <form onSubmit={submit} className={cn("flex flex-wrap items-end gap-3", className)}>
      <Segmented value={kind} onChange={setKind} options={[{ value: "RENT", label: "Rent" }, { value: "SALE", label: "Buy" }]} />
      <label className="flex flex-[1_1_180px] flex-col gap-[7px] text-[13px] font-semibold text-foreground/85">City or area<Input name="city" placeholder="Bengaluru" /></label>
      <label className="flex flex-[1_1_180px] flex-col gap-[7px] text-[13px] font-semibold text-foreground/85">{kind === "RENT" ? "Monthly budget up to (₹)" : "Budget up to (₹)"}<Input name="max" type="number" min={0} placeholder="50000" /></label>
      <label className="flex flex-[1_1_140px] flex-col gap-[7px] text-[13px] font-semibold text-foreground/85">
        Bedrooms
        <FormSelect name="beds" options={[{ value: "", label: "Any" }, ...[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} BHK or more` }))]} />
      </label>
      <Button type="submit" className="px-6"><SearchIcon /> Search homes</Button>
    </form>
  );
}

