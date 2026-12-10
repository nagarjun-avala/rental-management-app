"use client";
import { useQuery } from "@tanstack/react-query";
import type { ScoreAppealDTO, ScoreDTO, ScoreEventDTO, ScoreHistoryDTO } from "@/contracts";
import { api } from "./api";
import { useAuth } from "./auth";

/*
 * The signed-in user's queries are keyed by their user ID. useAuth() has no user while a streamed Suspense
 * boundary hydrates, so the key then points at an empty cache entry and the first render matches the server HTML.
 * Keyed only by ["score", "me"], a boundary that hydrated late (the sidebar's HomeTrust card, the listing page)
 * read the score another boundary had already fetched and rendered "HomeTrust 712" over the server's "HomeTrust"
 * (React #418). The ID in the key also keeps one account's data from showing after signing in as another.
 */

/** The signed-in tenant's HomeTrust score (Phase 4). */
export function useMyScore() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "me", user?.id], queryFn: () => api<ScoreDTO>("/scores/me"), enabled: !!user, staleTime: 60_000 });
}
export function useScoreHistory() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "history", user?.id], queryFn: () => api<ScoreHistoryDTO>("/scores/me/history"), enabled: !!user });
}
export function useScoreEvents(limit = 50) {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "events", limit, user?.id], queryFn: () => api<{ items: ScoreEventDTO[] }>(`/scores/me/events?limit=${limit}`), enabled: !!user });
}
export function useMyAppeals() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "appeals", user?.id], queryFn: () => api<{ items: ScoreAppealDTO[] }>("/scores/appeals"), enabled: !!user });
}

/** "+3", "−2", "<1" for an event's effect on today's score. */
export function impactLabel(v: number) {
  if (Math.abs(v) < 0.5) return v === 0 ? "0" : v > 0 ? "+<1" : "−<1";
  const r = Math.round(v);
  return r > 0 ? `+${r}` : `−${Math.abs(r)}`;
}
export const fmtScoreDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
