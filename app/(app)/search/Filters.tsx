"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { FURNISHING, PROPERTY_TYPES, TENANT_PREFERENCES, label, paiseToRupees, rupeesToPaise } from "@/contracts";
import { Button, Check, Field, Input, Segmented, Select, cx } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const FURNISH_LABEL: Record<string, string> = { FULLY_FURNISHED: "Furnished", SEMI_FURNISHED: "Semi-furnished", UNFURNISHED: "Unfurnished" };

/** Filter panel from the "Find a home" design. Prices typed in rupees, sent as paise. */
export function Filters({ params }: { params: Record<string, string> }) {
  const router = useRouter();
  const { user } = useAuth();
  const [kind, setKind] = useState<"RENT" | "SALE">(params.kind === "SALE" ? "SALE" : "RENT");
  const [beds, setBeds] = useState(params.minBedrooms ?? "");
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
    for (const key of ["minPrice", "maxPrice"]) {
      const v = Number(fd.get(key));
      if (v > 0) q.set(key, String(rupeesToPaise(v)));
    }
    if (beds) q.set("minBedrooms", beds);
    const pt = fd.getAll("propertyTypes").join(",");
    if (pt) q.set("propertyTypes", pt);
    const fu = fd.getAll("furnishing").join(",");
    if (fu) q.set("furnishing", fu);
    if (fd.get("petsAllowed")) q.set("petsAllowed", "true");
    router.push(`/search?${q}`);
  }

  const save = useMutation({
    mutationFn: () => {
      const filters: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(params)) {
        if (k === "page") continue;
        filters[k] = ["minPrice", "maxPrice", "minBedrooms"].includes(k) ? Number(v) : k === "petsAllowed" ? v === "true" : ["propertyTypes", "furnishing"].includes(k) ? v.split(",") : v;
      }
      const name = [params.city, params.q, params.minBedrooms && `${params.minBedrooms}+ BHK`, params.kind === "SALE" ? "buy" : "rent"].filter(Boolean).join(" · ") || "My search";
      return api("/saved-searches", { method: "POST", json: { name, filters } });
    },
    onSuccess: () => setSaved(true),
  });

  return (
    <form onSubmit={submit} aria-label="Filters" className="flex flex-col gap-[18px] rounded-2xl border border-line bg-surface p-6" key={JSON.stringify(params)}>
      <Segmented value={kind} onChange={setKind} options={[{ value: "RENT", label: "Rent" }, { value: "SALE", label: "Buy" }]} />
      <Field label="City or area"><Input name="city" defaultValue={params.city} placeholder="Bengaluru" /></Field>
      <div>
        <div className="mb-1 text-[13px] text-muted">{kind === "RENT" ? "Monthly budget (₹)" : "Budget (₹)"}</div>
        <div className="flex gap-2">
          <Input name="minPrice" type="number" min={0} placeholder="Min" aria-label="Minimum price in rupees" defaultValue={rupees("minPrice")} />
          <Input name="maxPrice" type="number" min={0} placeholder="Max" aria-label="Maximum price in rupees" defaultValue={rupees("maxPrice")} />
        </div>
      </div>
      <div>
        <div className="mb-1.5 text-[13px] text-muted">Bedrooms</div>
        <div className="flex flex-wrap gap-2">
          {[["1", "1"], ["2", "2"], ["3", "3"], ["4", "4+"]].map(([v, t]) => (
            <button
              key={v}
              type="button"
              aria-pressed={beds === v}
              onClick={() => setBeds(beds === v ? "" : v)}
              className={cx("min-h-11 min-w-12 rounded-[10px] border px-3 font-semibold", beds === v ? "border-primary bg-tint text-tintfg" : "border-line bg-surface text-fg hover:bg-surface2")}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[13px] text-muted">Furnishing</legend>
        {[...FURNISHING].reverse().map((t) => (
          <Check key={t} name="furnishing" value={t} defaultChecked={furn.has(t)}>{FURNISH_LABEL[t]}</Check>
        ))}
      </fieldset>
      <label className="flex items-start gap-2.5 rounded-xl bg-tint p-3 text-sm text-tintfg opacity-80" title="Arrives with HomeTrust scores in Phase 4">
        <input type="checkbox" disabled className="mt-0.5 size-[18px]" />
        <span>Only show homes I qualify for, based on my score <span className="block text-xs">Arrives with HomeTrust in Phase 4</span></span>
      </label>
      <button type="button" className="self-start text-sm font-semibold text-tintfg" onClick={() => setMore((m) => !m)} aria-expanded={more}>
        {more ? "Fewer filters" : "More filters"}
      </button>
      {more && (
        <div className="flex flex-col gap-4">
          <Field label="Keyword or locality"><Input name="q" defaultValue={params.q} placeholder="Indiranagar, metro…" /></Field>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1.5 text-[13px] text-muted">Property type</legend>
            {PROPERTY_TYPES.map((t) => <Check key={t} name="propertyTypes" value={t} defaultChecked={types.has(t)}>{label(t)}</Check>)}
          </fieldset>
          {kind === "RENT" && (
            <>
              <Field label="I am">
                <Select name="preferredTenants" defaultValue={params.preferredTenants ?? ""}>
                  <option value="">Anyone</option>
                  {TENANT_PREFERENCES.filter((t) => t !== "ANY").map((t) => <option key={t} value={t}>{label(t)}</option>)}
                </Select>
              </Field>
              <Check name="petsAllowed" defaultChecked={params.petsAllowed === "true"}>Pets allowed</Check>
            </>
          )}
          <Field label="Available by"><Input name="availableBy" type="date" defaultValue={params.availableBy} /></Field>
        </div>
      )}
      <Button type="submit" size="lg" className="rounded-[10px] px-4">Apply filters</Button>
      {user && (
        <Button variant="secondary" disabled={save.isPending || saved} onClick={() => save.mutate()}>
          {saved ? "Search saved" : "Save this search"}
        </Button>
      )}
      {save.error && <p className="text-xs text-redfg">{save.error.message}</p>}
    </form>
  );
}
