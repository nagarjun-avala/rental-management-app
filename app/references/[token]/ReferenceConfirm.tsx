"use client";
import { use, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { ReferenceRequestDTO } from "@/contracts";
import { Callout, ErrorText, Field, Loading, Logo, Panel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

export function ReferenceConfirm({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["reference", token], queryFn: () => api<ReferenceRequestDTO>(`/references/${token}`), retry: false });
  const [note, setNote] = useState("");
  const answer = useMutation({ mutationFn: (decision: "CONFIRM" | "DECLINE") => api<{ status: string }>(`/references/${token}`, { method: "POST", json: { decision, note: note.trim() || undefined } }) });
  const d = q.data;
  const done = answer.data?.status ?? (d && d.status !== "WAITING" ? d.status : null);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[560px] flex-col gap-6 px-5 py-10">
      <Logo href="/" />
      {q.isLoading ? (
        <Loading />
      ) : !d ? (
        <Callout tone="muted">This link isn&apos;t valid any more. Ask the person who sent it for a new one.</Callout>
      ) : done ? (
        <Panel>
          <h1 className="font-display text-2xl font-bold">Thank you</h1>
          <p className="text-muted-foreground">{done === "CONFIRMED" ? `You confirmed ${d.tenantName}'s reference.` : `You declined to be ${d.tenantName}'s reference.`} You can close this page.</p>
        </Panel>
      ) : (
        <Panel className="gap-4">
          <h1 className="font-display text-2xl font-bold">{d.tenantName} named you as a reference</h1>
          <p className="text-muted-foreground">
            {d.tenantName} is renting through HomeLedger and listed you, {d.name}, as their {d.relation.toLowerCase()}. Confirming tells landlords that you know {d.tenantName.split(" ")[0]} and would recommend them as a tenant. Nothing else is shared, and you won&apos;t be contacted again.
          </p>
          <Field label="A line about them (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} /></Field>
          <ErrorText error={answer.error} />
          <div className="flex flex-wrap gap-2">
            <Button disabled={answer.isPending} onClick={() => answer.mutate("CONFIRM")}>I confirm</Button>
            <Button variant="ghost" disabled={answer.isPending} onClick={() => answer.mutate("DECLINE")}>I don&apos;t know them well enough</Button>
          </div>
        </Panel>
      )}
    </main>
  );
}
