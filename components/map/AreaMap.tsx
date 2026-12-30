"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "./map-config";

/** Approximate area of one home (the public coordinates are already rounded to about 1 km). Browser only. */
export default function AreaMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false, center: [latitude, longitude], zoom: 14 });
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 16 }).addTo(m);
    L.circle([latitude, longitude], { radius: 600, color: "#5046e5", weight: 2, fillOpacity: 0.15, className: "hl-area-circle" }).addTo(m);
    return () => {
      m.remove();
    };
  }, [latitude, longitude]);
  return <div ref={el} className="hl-map h-full w-full" role="region" aria-label="Approximate location of this home" />;
}
