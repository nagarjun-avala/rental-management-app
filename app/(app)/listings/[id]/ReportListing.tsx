"use client";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { REPORT_REASONS, moderationLabel } from "@/contracts";
import { ErrorText, Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { FormSelect } from "@/components/form-select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FlagIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

/** Lets a signed-in tenant flag a listing for the HomeLedger team to review. */
export function ReportListing({ listingId }: { listingId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => api(`/listings/${listingId}/report`, { method: "POST", json: body }),
  });
  if (!user) return null;

  if (send.isSuccess || send.error?.message.includes("already reported"))
    return <p className="text-[13px] text-muted-foreground">Thanks. Our team will review this listing. The owner isn&apos;t told who reported it.</p>;

  if (!open)
    return (
      <Button variant="link" size="sm" onClick={() => setOpen(true)} className="h-auto self-start p-0 text-[13px] font-medium text-muted-foreground">
        <FlagIcon /> Report this listing
      </Button>
    );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    send.mutate({ reason: f.reason, details: f.details });
  }

  return (
    <Card className="gap-3 p-4 shadow-none">
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="font-semibold">Report this listing</div>
      <Field label="What's wrong?">
        <FormSelect name="reason" required placeholder="Choose one" value={reason} onValueChange={setReason} options={REPORT_REASONS.map((r) => ({ value: r, label: moderationLabel(r) }))} />
      </Field>
      <Field label="Details (optional)">
        <Textarea name="details" rows={3} maxLength={1000} placeholder="What did you see? This helps us check quickly." />
      </Field>
      <ErrorText error={send.error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={send.isPending || !reason}>{send.isPending ? "Sending…" : "Send report"}</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
    </Card>
  );
}
