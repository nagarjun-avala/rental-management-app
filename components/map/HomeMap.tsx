"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { MapPinDTO } from "@/contracts";
import { MAP_ATTRIBUTION, MAP_TILE_URL, INDIA_CENTER, INDIA_ZOOM, shortPrice, type Bounds } from "./map-config";

/**
 * Leaflet map of search pins (browser only: Leaflet reads `window` when imported, so it is loaded through
 * next/dynamic with ssr: false in ./index.tsx). Pins are price tags; a click opens a small card linking to the home.
 * Card text is set with textContent, never as HTML (titles are typed by owners).
 */
export default function HomeMap({
  pins,
  bounds,
  onMoved,
  locateSignal,
}: {
  pins: MapPinDTO[];
  /** The map box from the URL. When missing, the map fits the pins (or shows India). */
  bounds?: Bounds | null;
  /** Called after the user pans or zooms, with the box now on screen. */
  onMoved?: (b: Bounds) => void;
  /** Bump to fly to the user's location. */
  locateSignal?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const moved = useRef(onMoved);
  useEffect(() => {
    moved.current = onMoved;
  }, [onMoved]);

  // Create the map once.
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, scrollWheelZoom: true, attributionControl: true });
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 18 }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    // Only moves the user makes count (fitBounds and setView from code run before this is attached).
    let ready = false;
    m.on("moveend", () => {
      if (!ready) return;
      const b = m.getBounds();
      moved.current?.({ north: round4(b.getNorth()), south: round4(b.getSouth()), east: round4(b.getEast()), west: round4(b.getWest()) });
    });
    map.current = m;
    if (bounds) m.fitBounds([[bounds.south, bounds.west], [bounds.north, bounds.east]]);
    else if (pins.length) m.fitBounds(L.latLngBounds(pins.map((p) => [p.latitude, p.longitude])).pad(0.15), { maxZoom: 14 });
    else m.setView(INDIA_CENTER, INDIA_ZOOM);
    setTimeout(() => (ready = true), 0);
    return () => {
      m.remove();
      map.current = null;
    };
    // The first view only; later URL changes come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pins.
  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    group.clearLayers();
    for (const p of pins) {
      const icon = L.divIcon({ className: "hl-pin", html: '<span class="hl-pin-tag"></span>', iconSize: [0, 0], iconAnchor: [0, 0] });
      const marker = L.marker([p.latitude, p.longitude], { icon, title: p.title, keyboard: true, riseOnHover: true });
      marker.on("add", () => {
        const tag = marker.getElement()?.firstElementChild;
        if (tag) tag.textContent = shortPrice(p.pricePaise, p.kind);
      });
      marker.bindPopup(() => popupCard(p), { maxWidth: 240, minWidth: 220, className: "hl-popup", offset: [0, -26] });
      group.addLayer(marker);
    }
  }, [pins]);

  // "Near me".
  useEffect(() => {
    if (!locateSignal || !map.current || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => map.current?.setView([pos.coords.latitude, pos.coords.longitude], 13),
      () => undefined,
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }, [locateSignal]);

  return <div ref={el} className="hl-map h-full w-full" role="region" aria-label="Map of homes" />;
}

function round4(n: number) {
  return Math.round(n * 10_000) / 10_000;
}

function popupCard(p: MapPinDTO): HTMLElement {
  const a = document.createElement("a");
  a.href = `/listings/${encodeURIComponent(p.id)}`;
  a.className = "hl-popup-card";
  if (p.photoUrl && /^https?:\/\//.test(p.photoUrl)) {
    const img = document.createElement("img");
    img.src = p.photoUrl;
    img.alt = "";
    img.loading = "lazy";
    a.appendChild(img);
  }
  const title = document.createElement("strong");
  title.textContent = p.title;
  const where = document.createElement("span");
  where.textContent = `${p.bedrooms} BHK · ${p.locality}, ${p.city}`;
  const price = document.createElement("b");
  price.textContent = shortPrice(p.pricePaise, p.kind, true);
  a.append(title, where, price);
  return a;
}
