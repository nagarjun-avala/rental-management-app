import { useQuery } from "@tanstack/react-query";
import type { LeaseDTO } from "@/contracts";
import { api } from "./api";

const today = () => new Date().toISOString().slice(0, 10);

/** A renewal that hasn't started yet: the lease it follows is still the current one. */
export const isUpcoming = (l: LeaseDTO) => !!l.renewedFromId && l.startDate > today() && ["PENDING_TENANT", "ACTIVE"].includes(l.status);

/** Upcoming renewals go last, so "my current lease" finds the one running now. */
const currentFirst = <T extends { items: LeaseDTO[] }>(data: T): T => ({ ...data, items: [...data.items].sort((a, b) => Number(isUpcoming(a)) - Number(isUpcoming(b))) });

export const useLeases = () => useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases"), select: currentFirst });
