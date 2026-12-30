import { formatINR } from "@/contracts";

/**
 * Map tiles. OpenStreetMap's own tiles by default (free, attribution required, fine for testing-level traffic).
 * For real traffic switch to a tile provider (MapTiler, Stadia, Carto...) by setting these two env vars.
 */
export const MAP_TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const MAP_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const INDIA_CENTER: [number, number] = [21.0, 78.9];
export const INDIA_ZOOM = 5;

export type Bounds = { north: number; south: number; east: number; west: number };

export function boundsFrom(params: Record<string, string>): Bounds | null {
  const n = Number(params.north), s = Number(params.south), e = Number(params.east), w = Number(params.west);
  if (![params.north, params.south, params.east, params.west].every(Boolean) || [n, s, e, w].some(Number.isNaN)) return null;
  return { north: n, south: s, east: e, west: w };
}

/** "₹35k", "₹1.2L", "₹85L", "₹2.4Cr" for pins; full = "₹35,000/mo" for the card. */
export function shortPrice(paise: number, kind: "RENT" | "SALE", full = false): string {
  if (full) return kind === "RENT" ? `${formatINR(paise)}/mo` : formatINR(paise);
  const r = paise / 100;
  const fmt = (v: number) => (v >= 10 ? Math.round(v).toString() : (Math.round(v * 10) / 10).toString());
  if (r >= 1_00_00_000) return `₹${fmt(r / 1_00_00_000)}Cr`;
  if (r >= 1_00_000) return `₹${fmt(r / 1_00_000)}L`;
  if (r >= 1_000) return `₹${fmt(r / 1_000)}k`;
  return `₹${Math.round(r)}`;
}
