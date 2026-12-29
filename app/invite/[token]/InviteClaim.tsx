"use client";
import { use, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatINR, type InviteClaimDTO, type InvitePreviewDTO } from "@/contracts";
import { ButtonLink, Callout, ErrorText, Loading, Logo, Panel, Row } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api, logout } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const day = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function InviteClaim({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const qc = useQueryClient();
  const { user, ready } = useAuth();
  const q = useQuery({ queryKey: ["invite", token], queryFn: () => api<InvitePreviewDTO>(`/invites/link/${token}`), retry: false });
  const claim = useMutation({
    mutationFn: () => api<InviteClaimDTO>(`/invites/link/${token}/claim`, { method: "POST" }),
    onSuccess: ({ leaseId }) => {
      qc.invalidateQueries({ queryKey: ["leases"] });
      router.replace(`/leases/${leaseId}`);
    },
  });

  // Once signed in, add the lease straight away: it still has to be accepted on the next screen.
  // An already used invite is tried too, so its own tenant lands on their lease.
  const tried = useRef<string | null>(null);
  const claimable = q.data?.status === "PENDING" || q.data?.status === "ACCEPTED";
  const { mutate } = claim;
  useEffect(() => {
    if (user && claimable && tried.current !== user.id) {
      tried.current = user.id;
      mutate();
    }
  }, [user, claimable, mutate]);

  const d = q.data;
  const next = encodeURIComponent(`/invite/${token}`);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[560px] flex-col gap-6 px-5 py-10">
      <Logo href="/" />
      {q.isLoading || !ready ? (
        <Loading />
      ) : !d ? (
        <Callout tone="muted">This link isn&apos;t valid. Ask the owner who sent it for a new one.</Callout>
      ) : d.status === "CANCELLED" || d.status === "EXPIRED" ? (
        <Callout tone="muted">This invite {d.status === "EXPIRED" ? "has expired" : "was cancelled"}. Ask {d.ownerName} to send it again.</Callout>
      ) : (
        <Panel className="gap-4">
          <h1 className="font-display text-2xl font-bold">{d.ownerName} invited you to rent {d.propertyTitle}</h1>
          <div>
            <Row k="Where" v={`${d.locality}, ${d.city}`} />
            <Row k="Monthly rent" v={formatINR(d.rentPaise)} />
            <Row k="Security deposit" v={formatINR(d.depositPaise)} />
            <Row k="Lease" v={`${day(d.startDate)} to ${day(d.endDate)}`} />
          </div>
          {!user ? (
            <>
              <p className="text-muted-foreground">
                Create a tenant account{d.emailHint ? ` with ${d.emailHint}` : d.phoneHint ? ` with the mobile number ending ${d.phoneHint}` : ""} to see the full terms. Nothing is agreed until you accept the lease.
              </p>
              <div className="flex flex-wrap gap-2">
                <ButtonLink href={`/register?next=${next}`} size="lg">Create account</ButtonLink>
                <ButtonLink href={`/login?next=${next}`} size="lg" variant="outline">I already have one</ButtonLink>
              </div>
            </>
          ) : claim.error ? (
            <>
              <ErrorText error={claim.error} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => claim.mutate()}>Try again</Button>
                <ButtonLink href="/settings/profile" variant="outline">Your profile</ButtonLink>
                <Button variant="ghost" onClick={() => logout()}>Sign out and use another account</Button>
              </div>
            </>
          ) : (
            <Loading />
          )}
        </Panel>
      )}
    </main>
  );
}
