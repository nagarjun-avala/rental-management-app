"use client";
import { useQuery } from "@tanstack/react-query";
import type { ScoreAppealDTO, ScoreDTO, ScoreEventDTO, ScoreHistoryDTO } from "@/contracts";
import { api } from "./api";
import { useAuth } from "./auth";

/** The signed-in tenant's HomeTrust score (Phase 4). */
export function useMyScore() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "me"], queryFn: () => api<ScoreDTO>("/scores/me"), enabled: !!user, staleTime: 60_000 });
}
export function useScoreHistory() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "history"], queryFn: () => api<ScoreHistoryDTO>("/scores/me/history"), enabled: !!user });
}
export function useScoreEvents(limit = 50) {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "events", limit], queryFn: () => api<{ items: ScoreEventDTO[] }>(`/scores/me/events?limit=${limit}`), enabled: !!user });
}
export function useMyAppeals() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "appeals"], queryFn: () => api<{ items: ScoreAppealDTO[] }>("/scores/appeals"), enabled: !!user });
}

/** "+3", "−2", "<1" for an event's effect on today's score. */
export function impactLabel(v: number) {
  if (Math.abs(v) < 0.5) return v === 0 ? "0" : v > 0 ? "+<1" : "−<1";
  const r = Math.round(v);
  return r > 0 ? `+${r}` : `−${Math.abs(r)}`;
}
export const fmtScoreDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
