"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ListingKind } from "@/contracts";
import { ButtonLink, ErrorText, Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/** "Apply to rent" / "Enquire" action: sends a real enquiry to the owner (Phase 1). */
export function EnquiryBox({ listingId, kind }: { listingId: string; kind: ListingKind }) {
  const { user, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => api(`/listings/${listingId}/enquiries`, { method: "POST", json: body }),
    onSuccess: () => setDone(true),
  });
  const cta = kind === "RENT" ? "Apply to rent" : "Enquire to buy";

  if (!ready) return null;
  if (!user)
    return (
      <>
        <ButtonLink href={`/login?next=/listings/${listingId}`} size="lg">{cta}</ButtonLink>
        <div className="text-[13px] text-muted-foreground">Sign in or create a free tenant account to contact the owner.</div>
      </>
    );
  if (done || send.error?.message.includes("already enquired"))
    return (
      <div className="rounded-xl bg-accent px-4 py-3.5 text-sm text-accent-foreground">
        <b>Sent.</b> The owner has your message and will get back to you. Track it on your <Link href="/dashboard" className="font-semibold underline">dashboard</Link>.
      </div>
    );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    send.mutate({ message: f.message, phone: f.phone ? f.phone.replace(/[\s-]/g, "") : undefined, moveInDate: f.moveInDate || undefined });
  }

  if (!open)
    return (
      <>
        <Button size="lg" onClick={() => setOpen(true)}>{cta}</Button>
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" disabled title="Saved homes arrive in a later phase">Save</Button>
          <Button variant="outline" className="flex-1" onClick={() => setOpen(true)}>Message owner</Button>
        </div>
        <div className="text-[13px] text-muted-foreground">Applying sends your message and contact details to the owner. Nothing else from your profile is shared.</div>
      </>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label="Message to the owner">
        <Textarea name="message" rows={4} required minLength={5} defaultValue={kind === "RENT" ? "Hi, I'm interested in this home. When can I visit?" : "Hi, I'm interested in buying this property. Can we talk?"} />
      </Field>
      <Field label="Mobile (optional)">
        <Input name="phone" inputMode="tel" placeholder="98xxxxxxxx" defaultValue={user.phone ?? ""} />
      </Field>
      {kind === "RENT" && (
        <Field label="Preferred move-in (optional)">
          <Input name="moveInDate" type="date" />
        </Field>
      )}
      <ErrorText error={send.error} />
      <Button type="submit" size="lg" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send to owner"}</Button>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}
