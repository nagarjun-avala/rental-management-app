"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { FURNISHING, PROPERTY_TYPES, TENANT_PREFERENCES, label, paiseToRupees, rupeesToPaise } from "@/contracts";
import { Check, Field, Segmented } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect } from "@/components/form-select";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useMyScore } from "@/lib/scores";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";

const RATING_STEPS = [["any", "Any"], ["3", "3★+"], ["4", "4★+"], ["4.5", "4.5★+"]] as const;
const PILL = "h-9 min-w-12 rounded-full bg-card px-3.5 text-[13.5px] font-medium shadow-none data-[state=on]:font-semibold hover:bg-muted hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground";

const FURNISH_LABEL: Record<string, string> = { FULLY_FURNISHED: "Furnished", SEMI_FURNISHED: "Semi-furnished", UNFURNISHED: "Unfurnished" };

/** Filter panel from the "Find a home" design. Prices typed in rupees, sent as paise. */
export function Filters({ params }: { params: Record<string, string> }) {
  const router = useRouter();
  const { user } = useAuth();
  const myScore = useMyScore().data;
  const [kind, setKind] = useState<"RENT" | "SALE">(params.kind === "SALE" ? "SALE" : "RENT");
  const [beds, setBeds] = useState(params.minBedrooms ?? "");
  const [minRating, setMinRating] = useState(params.minHomeRating ?? "");
  const [minOwnerRating, setMinOwnerRating] = useState(params.minOwnerRating ?? "");
  const [more, setMore] = useState(Boolean(params.propertyTypes || params.preferredTenants || params.petsAllowed || params.availableBy || params.q));
  const [saved, setSaved] = useState(false);
  const types = new Set((params.propertyTypes ?? "").split(",").filter(Boolean));
  const furn = new Set((params.furnishing ?? "").split(",").filter(Boolean));
  const rupees = (k: string) => (params[k] ? String(paiseToRupees(Number(params[k]))) : "");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const q = new URLSearchParams({ kind });
    for (const key of ["city", "q", "preferredTenants", "availableBy"]) {
      const v = String(fd.get(key) ?? "").trim();
      if (v) q.set(key, v);
    }
    if (params.sort) q.set("sort", params.sort);
    // Keep the map view and its area when filters change.
    for (const key of ["view", "north", "south", "east", "west"]) if (params[key]) q.set(key, params[key]);
    for (const key of ["minPrice", "maxPrice"]) {
      const v = Number(fd.get(key));
      if (v > 0) q.set(key, String(rupeesToPaise(v)));
    }
    if (beds) q.set("minBedrooms", beds);
    if (minRating) {
      q.set("minHomeRating", minRating);
      if (fd.get("includeUnrated")) q.set("includeUnrated", "true");
    }
    if (minOwnerRating) {
      q.set("minOwnerRating", minOwnerRating);
      if (fd.get("includeUnratedOwners")) q.set("includeUnratedOwners", "true");
    }
    const pt = fd.getAll("propertyTypes").join(",");
    if (pt) q.set("propertyTypes", pt);
    const fu = fd.getAll("furnishing").join(",");
    if (fu) q.set("furnishing", fu);
    if (fd.get("petsAllowed")) q.set("petsAllowed", "true");
    if (kind === "RENT" && fd.get("qualify") && myScore) q.set("qualifyScore", String(myScore.score));
    router.push(`/search?${q}`);
  }

  const save = useMutation({
    mutationFn: () => {
      const filters: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(params)) {
        if (k === "page" || k === "view") continue;
        filters[k] =  ["minPrice", "maxPrice", "minBedrooms", "qualifyScore", "minHomeRating", "minOwnerRating", "north", "south", "east", "west"].includes(k) ? Number(v) : ["petsAllowed", "includeUnrated", "includeUnratedOwners"].includes(k) ? v === "true" : ["propertyTypes", "furnishing"].includes(k) ? v.split(",") : v;
      }
      const name = [params.city, params.q, params.north && "map area", params.minBedrooms && `${params.minBedrooms}+ BHK`, params.kind === "SALE" ? "buy" : "rent"].filter(Boolean).join(" · ") || "My search";
      return api("/saved-searches", { method: "POST", json: { name, filters } });
    },
    onSuccess: () => setSaved(true),
  });

  return (
    <form onSubmit={submit} aria-label="Filters" className="flex flex-col gap-[18px] rounded-2xl border bg-card p-6 shadow-card" key={JSON.stringify(params)}>
      <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Filters</h2>
      <Segmented className="w-full" label="Rent or buy" value={kind} onChange={setKind} options={[{ value: "RENT", label: "Rent" }, { value: "SALE", label: "Buy" }]} />
      <Field label="City or area"><Input name="city" defaultValue={params.city} placeholder="Bengaluru" /></Field>
      <div>
        <div className="mb-1 text-[13px] font-semibold text-foreground/85">{kind === "RENT" ? "Monthly budget (₹)" : "Budget (₹)"}</div>
        <div className="flex gap-2">
          <Input name="minPrice" type="number" min={0} placeholder="Min" aria-label="Minimum price in rupees" defaultValue={rupees("minPrice")} />
          <Input name="maxPrice" type="number" min={0} placeholder="Max" aria-label="Maximum price in rupees" defaultValue={rupees("maxPrice")} />
        </div>
      </div>
      <div>
        <div className="mb-1.5 text-[13px] font-semibold text-foreground/85">Bedrooms</div>
        <ToggleGroup type="single" value={beds} onValueChange={setBeds} spacing={2} aria-label="Minimum bedrooms" className="flex-wrap">
          {[["1", "1"], ["2", "2"], ["3", "3"], ["4", "4+"]].map(([v, t]) => (
            <ToggleGroupItem
              key={v}
              value={v}
              variant="outline"
              className="h-9 min-w-12 rounded-full bg-card px-3.5 text-[13.5px] font-medium shadow-none data-[state=on]:font-semibold hover:bg-muted hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
            >
              {t}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div>
        <div className="mb-1.5 text-[13px] font-semibold text-foreground/85">Home rating</div>
        <ToggleGroup type="single" value={minRating || "any"} onValueChange={(v) => setMinRating(v === "any" ? "" : v)} spacing={2} aria-label="Minimum home rating from past tenants" className="flex-wrap">
          {RATING_STEPS.map(([v, t]) => (
            <ToggleGroupItem
              key={v}
              value={v}
              variant="outline"
              className={PILL}
            >
              {t}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {minRating && <Check name="includeUnrated" defaultChecked={params.includeUnrated === "true"} className="mt-2">Include new homes with no reviews</Check>}
      </div>
      <div>
        <div className="mb-1.5 text-[13px] font-semibold text-foreground/85">Owner rating</div>
        <ToggleGroup type="single" value={minOwnerRating || "any"} onValueChange={(v) => setMinOwnerRating(v === "any" ? "" : v)} spacing={2} aria-label="Minimum owner rating from past tenants" className="flex-wrap">
          {RATING_STEPS.map(([v, t]) => (
            <ToggleGroupItem key={v} value={v} variant="outline" className={PILL}>
              {t}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {minOwnerRating && <Check name="includeUnratedOwners" defaultChecked={params.includeUnratedOwners === "true"} className="mt-2">Include owners with no reviews yet</Check>}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[13px] font-semibold text-foreground/85">Furnishing</legend>
        {[...FURNISHING].reverse().map((t) => (
          <Check key={t} name="furnishing" value={t} defaultChecked={furn.has(t)}>{FURNISH_LABEL[t]}</Check>
        ))}
      </fieldset>
      {kind === "RENT" && (
        <Label className={cn("items-start gap-2.5 rounded-xl bg-accent p-3 text-sm font-normal leading-normal text-accent-foreground", !myScore && "opacity-80")}>
          <Checkbox name="qualify" defaultChecked={!!params.qualifyScore} disabled={!myScore} className="mt-0.5 size-[18px]" />
          <span>
            Only show homes I qualify for, based on my score
            <span className="block text-xs">{myScore ? `Homes with no minimum, or a minimum of ${myScore.score} or less` : user ? "Loading your score…" : "Sign in to use your HomeTrust score"}</span>
          </span>
        </Label>
      )}
      <Button variant="link" className="h-auto self-start p-0 text-sm text-accent-foreground has-[>svg]:px-0" onClick={() => setMore((m) => !m)} aria-expanded={more}>
        {more ? "Fewer filters" : "More filters"} {more ? <ChevronUpIcon /> : <ChevronDownIcon />}
      </Button>
      {more && (
        <div className="flex flex-col gap-4">
          <Field label="Keyword or locality"><Input name="q" defaultValue={params.q} placeholder="Indiranagar, metro…" /></Field>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1.5 text-[13px] font-semibold text-foreground/85">Property type</legend>
            {PROPERTY_TYPES.map((t) => <Check key={t} name="propertyTypes" value={t} defaultChecked={types.has(t)}>{label(t)}</Check>)}
          </fieldset>
          {kind === "RENT" && (
            <>
              <Field label="I am">
                <FormSelect
                  name="preferredTenants"
                  defaultValue={params.preferredTenants ?? ""}
                  options={[{ value: "", label: "Anyone" }, ...TENANT_PREFERENCES.filter((t) => t !== "ANY").map((t) => ({ value: t, label: label(t) }))]}
                />
              </Field>
              <Check name="petsAllowed" defaultChecked={params.petsAllowed === "true"}>Pets allowed</Check>
            </>
          )}
          <Field label="Available by"><Input name="availableBy" type="date" defaultValue={params.availableBy} /></Field>
        </div>
      )}
      <Button type="submit" size="lg" className="rounded-[10px] px-4">Apply filters</Button>
      {user && (
        <Button variant="outline" disabled={save.isPending || saved} onClick={() => save.mutate()}>
          {saved ? "Search saved" : "Save this search"}
        </Button>
      )}
      {user && (
        <p className="-mt-2 text-xs text-muted-foreground">
          {saved ? (
            <>Saved. We&apos;ll let you know when a new home matches. Manage alerts on your <Link href="/dashboard" className="underline">dashboard</Link>.</>
          ) : (
            "Get an alert when a new home matches these filters."
          )}
        </p>
      )}
      {save.error && <p className="text-xs text-bad-fg">{save.error.message}</p>}
    </form>
  );
}
