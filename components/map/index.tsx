"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { CrosshairIcon, SearchIcon, XIcon } from "lucide-react";
import type { MapPinDTO } from "@/contracts";
import { Button } from "@/components/ui/button";
import { boundsFrom, type Bounds } from "./map-config";

// Leaflet touches `window` on import, so the maps render in the browser only.
const HomeMap = dynamic(() => import("./HomeMap"), { ssr: false, loading: () => <MapPlaceholder /> });
const AreaMapInner = dynamic(() => import("./AreaMap"), { ssr: false, loading: () => <MapPlaceholder /> });

function MapPlaceholder() {
  return <div className="h-full w-full animate-pulse rounded-2xl bg-muted" aria-hidden="true" />;
}

/**
 * Search map: pins for the current filters. Panning shows "Search this area", which puts the map box in the URL
 * (north/south/east/west), so the list below and a saved search follow it.
 */
export function SearchMap({ pins, params, limited }: { pins: MapPinDTO[]; params: Record<string, string>; limited: boolean }) {
  const router = useRouter();
  const bounds = boundsFrom(params);
  const [pending, setPending] = useState<Bounds | null>(null);
  const [locate, setLocate] = useState(0);
  const onMoved = useCallback((b: Bounds) => setPending(b), []);

  function go(b: Bounds | null) {
    const q = new URLSearchParams(params);
    for (const k of ["north", "south", "east", "west", "page"]) q.delete(k);
    if (b) for (const [k, v] of Object.entries(b)) q.set(k, String(v));
    q.set("view", "map");
    setPending(null);
    router.push(`/search?${q}`, { scroll: false });
  }

  return (
    <div className="relative h-[min(62vh,520px)] min-h-[340px] overflow-hidden rounded-2xl border shadow-card">
      <HomeMap pins={pins} bounds={bounds} onMoved={onMoved} locateSignal={locate} />
      <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] flex justify-center gap-2 px-3">
        {pending && (
          <Button size="sm" className="pointer-events-auto rounded-full shadow-card" onClick={() => go(pending)}>
            <SearchIcon /> Search this area
          </Button>
        )}
        {!pending && bounds && (
          <Button size="sm" variant="outline" className="pointer-events-auto rounded-full bg-card shadow-card" onClick={() => go(null)}>
            <XIcon /> Clear map area
          </Button>
        )}
      </div>
      <div className="absolute bottom-7 right-3 z-[500]">
        <Button size="sm" variant="outline" className="rounded-full bg-card shadow-card" onClick={() => setLocate((n) => n + 1)} aria-label="Show homes near me">
          <CrosshairIcon /> Near me
        </Button>
      </div>
      {limited && (
        <div className="absolute bottom-7 left-3 z-[500] rounded-full bg-card/95 px-3 py-1 text-xs font-medium shadow-card">
          Showing the first {pins.length} homes. Zoom in to see more.
        </div>
      )}
    </div>
  );
}

/** The home's area on the listing page: a circle about 1 km wide, never the exact spot. */
export function AreaMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  return (
    <div className="h-[240px] overflow-hidden rounded-2xl border">
      <AreaMapInner latitude={latitude} longitude={longitude} />
    </div>
  );
}
