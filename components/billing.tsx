"use client";
/** Phase 2 building blocks shared by the tenant screens: status pills, invoice breakdown, statement, offline payment form, checkout. */
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { billingLabel, formatINR, OFFLINE_METHODS, rupeesToPaise, type CheckoutDTO, type InvoiceDTO, type LeaseStatementDTO } from "@/contracts";
import { ErrorText, Field, Pill, Row, toneFor } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";

export const fmtDate = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00Z` : s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: s.length === 10 ? "UTC" : undefined });
export const fmtShort = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00Z` : s).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: s.length === 10 ? "UTC" : undefined });
export const periodLabel = (i: Pick<InvoiceDTO, "kind" | "periodStart">) =>
  i.kind === "DEPOSIT" ? "Security deposit" : `Rent, ${new Date(`${i.periodStart}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}`;
const todayISO = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

export function InvoicePill({ i }: { i: InvoiceDTO }) {
  const text = i.displayStatus === "OVERDUE" ? `Overdue ${i.daysLate} ${i.daysLate === 1 ? "day" : "days"}` : i.status === "PAID" && i.paidOnTime === false ? "Paid late" : billingLabel(i.displayStatus);
  return <Pill tone={i.status === "PAID" && i.paidOnTime === false ? "warn" : toneFor(i.displayStatus)}>{text}</Pill>;
}

export function InvoiceBreakdown({ i }: { i: InvoiceDTO }) {
  const prorated = i.kind === "RENT" && i.billedDays < i.monthDays;
  return (
    <div className="flex flex-col gap-1.5">
      {i.rentPaise > 0 && <Row k={prorated ? `Rent, ${i.billedDays} of ${i.monthDays} days` : "Monthly rent"} v={formatINR(i.rentPaise)} />}
      {i.maintenancePaise > 0 && <Row k="Maintenance" v={formatINR(i.maintenancePaise)} />}
      {i.depositPaise > 0 && <Row k="Security deposit (refundable)" v={formatINR(i.depositPaise)} />}
      {i.lateFeePaise > 0 && <Row k="Late fee" v={<span className="font-semibold text-bad-fg">{formatINR(i.lateFeePaise)}</span>} />}
      {i.creditPaise > 0 && <Row k="Repair credit" v={<span className="font-semibold text-accent-foreground">−{formatINR(i.creditPaise)}</span>} />}
      {i.paidPaise > 0 && <Row k="Paid so far" v={<span className="text-accent-foreground">−{formatINR(i.paidPaise)}</span>} />}
      {i.pendingPaise > 0 && <Row k="Waiting for owner to confirm" v={formatINR(i.pendingPaise)} />}
      <Row k={i.status === "PAID" ? "Total paid" : "Left to pay"} v={formatINR(i.status === "PAID" ? i.totalPaise : i.outstandingPaise)} strong />
    </div>
  );
}

export function StatementTable({ s, limit }: { s: LeaseStatementDTO; limit?: number }) {
  const lines = limit ? s.lines.slice(0, limit) : s.lines;
  return (
    <Table className="min-w-[440px]">
      <TableHeader>
        <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent">
          <TableHead className="pl-0 font-semibold text-muted-foreground">Date</TableHead>
          <TableHead className="font-semibold text-muted-foreground">Item</TableHead>
          <TableHead className="text-right font-semibold text-muted-foreground">Amount</TableHead>
          <TableHead className="pr-0 text-right font-semibold text-muted-foreground">Balance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((l) => (
          <TableRow key={l.id}>
            <TableCell className="py-3 pl-0 text-muted-foreground whitespace-nowrap">{fmtShort(l.date)}</TableCell>
            <TableCell className="whitespace-normal py-3">
              <div>{l.memo.split(" · ")[0]}</div>
              <div className="text-xs text-muted-foreground">{billingLabel(l.kind)}</div>
            </TableCell>
            <TableCell className={`tabular py-3 text-right ${l.amountPaise < 0 ? "text-accent-foreground" : ""}`}>{l.amountPaise < 0 ? `−${formatINR(-l.amountPaise)}` : formatINR(l.amountPaise)}</TableCell>
            <TableCell className="tabular py-3 pr-0 text-right">{formatINR(l.balancePaise)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** "I paid the owner directly": the owner confirms it before it counts. */
export function OfflinePaymentForm({ invoice, onDone }: { invoice: InvoiceDTO; onDone?: () => void }) {
  const qc = useQueryClient();
  const room = invoice.outstandingPaise - invoice.pendingPaise;
  const m = useMutation({
    mutationFn: (body: unknown) => api(`/invoices/${invoice.id}/offline`, { method: "POST", json: body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["statement"] });
      onDone?.();
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    m.mutate({ amountPaise: rupeesToPaise(Number(f.get("amount"))), method: f.get("method"), reference: String(f.get("reference") ?? ""), paidOn: f.get("paidOn") });
  }
  if (room <= 0) return <p className="text-sm text-muted-foreground">Everything left on this invoice is already waiting for your owner to confirm.</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (₹)"><Input name="amount" type="number" min={1} step="1" max={room / 100} defaultValue={room / 100} required /></Field>
        <Field label="Paid by"><FormSelect name="method" defaultValue="UPI" options={OFFLINE_METHODS.map((v) => ({ value: v, label: billingLabel(v) }))} /></Field>
        <Field label="Reference (UPI ref, UTR or cheque no.)" hint="Helps your owner find it"><Input name="reference" maxLength={80} placeholder="e.g. 433912345678" /></Field>
        <Field label="Date paid"><Input name="paidOn" type="date" max={todayISO()} defaultValue={todayISO()} required /></Field>
      </div>
      <ErrorText error={m.error} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="outline" disabled={m.isPending}>{m.isPending ? "Sending…" : "Send to owner to confirm"}</Button>
        <span className="text-sm text-muted-foreground">It counts once your owner confirms they received it.</span>
      </div>
    </form>
  );
}

// ---------- Online checkout ----------
type RazorpayCtor = new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: { error?: { description?: string } }) => void) => void };
declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}
function loadRazorpay(): Promise<RazorpayCtor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Couldn't load Razorpay Checkout")));
    s.onerror = () => reject(new Error("Couldn't load Razorpay Checkout. Check your connection."));
    document.body.appendChild(s);
  });
}

/** Opens Razorpay Checkout (or the mock gateway dialog in development) for an invoice. */
export function PayOnlineButton({ invoice, size = "lg", className }: { invoice: InvoiceDTO; size?: "lg" | "default"; className?: string }) {
  const qc = useQueryClient();
  const [mock, setMock] = useState<CheckoutDTO | null>(null);
  const [method, setMethod] = useState("UPI");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["invoices"] });
    qc.invalidateQueries({ queryKey: ["statement"] });
  };

  async function start() {
    setError(null);
    setBusy(true);
    try {
      const co = await api<CheckoutDTO>(`/invoices/${invoice.id}/checkout`, { method: "POST" });
      if (co.gateway === "MOCK") {
        setMock(co);
        return;
      }
      const Rzp = await loadRazorpay();
      const rzp = new Rzp({
        key: co.keyId,
        amount: co.amountPaise,
        currency: co.currency,
        name: "HomeLedger",
        description: co.description,
        order_id: co.orderId,
        prefill: { name: co.prefill.name, email: co.prefill.email, contact: co.prefill.contact ?? undefined },
        notes: { invoice: co.invoiceNumber },
        theme: { color: "#2f6b4f" },
        handler: async (r: Record<string, string>) => {
          try {
            await api(`/payments/${co.paymentId}/verify`, { method: "POST", json: r });
          } catch (e) {
            setError(e);
          }
          refresh();
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", (r) => setError(new Error(r.error?.description ?? "Payment failed")));
      rzp.open();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  async function finishMock(outcome: "success" | "failure") {
    if (!mock) return;
    setBusy(true);
    try {
      await api(`/payments/${mock.paymentId}/mock-complete`, { method: "POST", json: { outcome, method } });
      if (outcome === "failure") setError(new Error("The bank declined the payment (test). Nothing was charged. Try again."));
      setMock(null);
      refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size={size} className={className} onClick={start} disabled={busy || !invoice.onlinePayable}>
        {busy && !mock ? "Opening…" : `Pay ${formatINR(invoice.outstandingPaise - invoice.pendingPaise)} online`}
      </Button>
      <ErrorText error={error} />
      <Dialog open={!!mock} onOpenChange={(o) => !o && setMock(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Test payment</DialogTitle>
            <DialogDescription>
              This server uses the mock gateway, so no money moves. With Razorpay keys set, the real Razorpay Checkout opens here instead.
            </DialogDescription>
          </DialogHeader>
          {mock && (
            <div className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between rounded-xl bg-muted px-4 py-3">
                <span className="text-sm text-muted-foreground">{mock.description}</span>
                <span className="tabular font-display text-2xl font-bold">{formatINR(mock.amountPaise)}</span>
              </div>
              <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-2 gap-2" aria-label="Payment method">
                {["UPI", "CARD", "NETBANKING", "WALLET"].map((v) => (
                  <Label key={v} className="min-h-11 gap-2.5 rounded-xl border px-3 py-2.5 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
                    <RadioGroupItem value={v} />{billingLabel(v)}
                  </Label>
                ))}
              </RadioGroup>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => finishMock("failure")} disabled={busy}>Simulate a decline</Button>
            <Button onClick={() => finishMock("success")} disabled={busy}>{busy ? "Paying…" : "Pay"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
