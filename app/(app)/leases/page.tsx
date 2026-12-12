"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatINR, label, type LeaseDTO } from "@/contracts";
import { Empty, Page, PageTitle, Panel, Pill, toneFor, PageLoading } from "@/components/common";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";

/** "Lease" in the sidebar: opens the current lease, or lists past and offered ones. */
function Leases() {
  const router = useRouter();
  const q = useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases") });
  const all = q.data?.items ?? [];
  const current = all.find((l) => l.status === "ACTIVE" || l.status === "NOTICE");
  useEffect(() => {
    if (current) router.replace(`/leases/${current.id}`);
  }, [current, router]);
  if (q.isLoading || current) return <PageLoading />;
  return (
    <Page narrow>
      <PageTitle eyebrow="Lease" title="Your leases" sub="Leases your owners send you show here. Accept one to start paying rent through HomeLedger." />
      <Panel>
        {all.length ? (
          all.map((l) => (
            <Link key={l.id} href={`/leases/${l.id}`} className="flex items-center justify-between gap-4 border-t border-line-soft py-3.5 first:border-t-0 hover:text-accent-foreground">
              <div className="min-w-0">
                <div className="font-semibold">{l.property.title}</div>
                <div className="text-sm text-muted-foreground">{l.owner.name} · {formatINR(l.rentPaise)}/month</div>
              </div>
              <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
            </Link>
          ))
        ) : (
          <Empty>No leases yet. <Link href="/search" className="font-semibold text-accent-foreground">Find a home</Link> and contact the owner to get started.</Empty>
        )}
      </Panel>
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Leases />
    </RequireAuth>
  );
}
