"use client";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { REPORT_REASONS, moderationLabel } from "@/contracts";
import { Button, ErrorText, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/** Lets a signed-in tenant flag a listing for the HomeLedger team to review. */
export function ReportListing({ listingId }: { listingId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => api(`/listings/${listingId}/report`, { method: "POST", json: body }),
  });
  if (!user) return null;

  if (send.isSuccess || send.error?.message.includes("already reported"))
    return <p className="text-[13px] text-muted">Thanks. Our team will review this listing. The owner isn&apos;t told who reported it.</p>;

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start text-[13px] font-medium text-muted underline-offset-2 hover:underline">
        Report this listing
      </button>
    );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    send.mutate({ reason: f.reason, details: f.details });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <div className="font-semibold">Report this listing</div>
      <Field label="What's wrong?">
        <Select name="reason" required defaultValue="">
          <option value="" disabled>
            Choose one
          </option>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {moderationLabel(r)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Details (optional)">
        <Textarea name="details" rows={3} maxLength={1000} placeholder="What did you see? This helps us check quickly." />
      </Field>
      <ErrorText error={send.error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send report"}</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
