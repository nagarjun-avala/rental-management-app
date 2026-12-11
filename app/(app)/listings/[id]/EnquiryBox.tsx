"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ListingKind } from "@/contracts";
import { ButtonLink, Check, ErrorText, Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useMyScore } from "@/lib/scores";
import { cn } from "@/lib/utils";
import { ShieldCheckIcon } from "lucide-react";

/** Phase 4: my HomeTrust score next to the owner's minimum, before I apply. */
export function ScoreMatch({ minScore }: { minScore: number | null }) {
  const { user } = useAuth();
  const s = useMyScore().data;
  const meets = !!s && (minScore == null || s.score >= minScore);
  return (
    <div className="flex gap-3 rounded-[10px] bg-white/10 px-4 py-3.5">
      <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-teal" />
      <div className="min-w-0">
        <b className="block text-teal">{minScore ? `Owner asks for a HomeTrust score of ${minScore}+` : "No minimum HomeTrust score"}</b>
        <span className="text-[13px] text-white/80">
          {!user
            ? "Sign in to see your score next to it."
            : !s
              ? "Checking your score…"
              : minScore == null
                ? `Your score is ${s.score} (${s.band}). You can share it with the owner when you apply.`
                : meets
                  ? `Your score is ${s.score}, which meets it. Share it when you apply so the owner can see.`
                  : `Your score is ${s.score}, ${minScore - s.score} below. You can still apply and offer a higher deposit or a guarantor.`}
        </span>
        {user && s && !meets && <Link href="/hometrust" className="mt-1 block text-[13px] font-semibold text-teal underline">See what would raise it</Link>}
      </div>
    </div>
  );
}

/** "Apply to rent" / "Enquire" action: sends an enquiry to the owner, optionally sharing my HomeTrust score (Phase 4). */
export function EnquiryBox({ listingId, kind, minScore = null }: { listingId: string; kind: ListingKind; minScore?: number | null }) {
  const { user, ready } = useAuth();
  const score = useMyScore().data;
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [offer, setOffer] = useState<"" | "HIGHER_DEPOSIT" | "GUARANTOR">("");
  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => api(`/listings/${listingId}/enquiries`, { method: "POST", json: body }),
    onSuccess: () => setDone(true),
  });
  const cta = kind === "RENT" ? "Apply to rent" : "Enquire to buy";
  const below = kind === "RENT" && minScore != null && !!score && score.score < minScore;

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
    const fd = new FormData(e.currentTarget);
    const f = Object.fromEntries(fd) as Record<string, string>;
    send.mutate({
      message: f.message,
      phone: f.phone ? f.phone.replace(/[\s-]/g, "") : undefined,
      moveInDate: f.moveInDate || undefined,
      ...(kind === "RENT" ? { shareScore: fd.get("shareScore") != null, offerKind: offer || undefined, offerNote: offer ? f.offerNote || undefined : undefined } : {}),
    });
  }

  if (!open)
    return (
      <>
        <Button size="lg" onClick={() => setOpen(true)}>{cta}</Button>
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" disabled title="Saved homes arrive in a later phase">Save</Button>
          <Button variant="outline" className="flex-1" onClick={() => setOpen(true)}>Message owner</Button>
        </div>
        <div className="text-[13px] text-muted-foreground">Applying sends your message and contact details to the owner. Your HomeTrust score is shared only if you tick the box.</div>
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
        <>
          <Field label="Preferred move-in (optional)">
            <Input name="moveInDate" type="date" />
          </Field>
          {/* Consent to share: always starts unticked, even when the owner asks for a minimum score (a pre-ticked box isn't consent). */}
          <div className="flex flex-col gap-1">
            <Check name="shareScore" className="items-start text-[13.5px] text-inherit">
              <span>Share my HomeTrust score{score ? ` (${score.score})` : ""} and its breakdown with this owner for this enquiry.</span>
            </Check>
            <p className="pl-7 text-[12.5px] opacity-80">
              {minScore ? "Optional, though this owner asks for a minimum score. " : "Optional. "}
              If you tick it, the owner sees your current score, your score in each category and a summary of your rental history while this enquiry is open, not the events behind it, your documents or your income. They keep the score you had today even if you stop sharing. Stop any time from your dashboard.{" "}
              <Link href="/privacy#hometrust" className="underline">How sharing works</Link>
            </p>
          </div>
          {below && (
            <fieldset className="flex flex-col gap-2 rounded-xl bg-white/10 p-3">
              <legend className="mb-1 text-[13px] font-semibold">Below the minimum? Offer something instead (optional)</legend>
              <div className="flex flex-wrap gap-2">
                {([["", "Nothing"], ["HIGHER_DEPOSIT", "Higher deposit"], ["GUARANTOR", "A guarantor"]] as const).map(([v, t]) => (
                  <Button key={v} type="button" size="sm" variant={offer === v ? "default" : "outline"} className={cn(offer !== v && "bg-transparent")} onClick={() => setOffer(v)} aria-pressed={offer === v}>{t}</Button>
                ))}
              </div>
              {offer && <Input name="offerNote" maxLength={500} placeholder={offer === "GUARANTOR" ? "Who would stand guarantor (e.g. my father, salaried)" : "e.g. 3 months' rent as deposit instead of 2"} aria-label="Details of your offer" />}
            </fieldset>
          )}
        </>
      )}
      <ErrorText error={send.error} />
      <Button type="submit" size="lg" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send to owner"}</Button>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}
