"use client";
/** Phase 2 building blocks shared by the tenant screens: status pills, invoice breakdown, statement, offline payment form, checkout. */
import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { billingLabel, formatINR, OFFLINE_METHODS, PROOF_REQUIRED_METHODS, rupeesToPaise, UTR_RE, type CheckoutDTO, type InvoiceDTO, type LeaseStatementDTO } from "@/contracts";
import { ErrorText, Field, Pill, Row, toneFor } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { putFile } from "@/lib/maintenance";

export const fmtDate = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00Z` : s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: s.length === 10 ? "UTC" : undefined });
export const fmtShort = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00Z` : s).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: s.length === 10 ? "UTC" : undefined });
export const periodLabel = (i: Pick<InvoiceDTO, "kind" | "periodStart">) =>
  i.kind === "DEPOSIT" ? "Security deposit" : `Rent, ${new Date(`${i.periodStart}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}`;
const todayISO = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

export function InvoicePill({ i }: { i: InvoiceDTO }) {
  const text = i.displayStatus === "OVERDUE" ? `Overdue ${i.daysLate} ${i.daysLate === 1 ? "day" : "days"}` : i.status === "PAID" && i.paidOnTime === false ? "Paid late" : billingLabel(i.displayStatus);
  return <Pill tone={i.status === "PAID" && i.paidOnTime === false ? "warn" : toneFor(i.displayStatus)}>{text}</Pill>;
}

/** "Late fee", plus the lease's cap for this invoice when there is one. */
export function lateFeeLabel(i: InvoiceDTO) {
  if (i.lateFeeCapPaise == null) return "Late fee";
  return i.lateFeePaise >= i.lateFeeCapPaise ? `Late fee (capped at ${formatINR(i.lateFeeCapPaise)})` : `Late fee (max ${formatINR(i.lateFeeCapPaise)})`;
}

export function InvoiceBreakdown({ i }: { i: InvoiceDTO }) {
  const prorated = i.kind === "RENT" && i.billedDays < i.monthDays;
  return (
    <div className="flex flex-col gap-1.5">
      {i.rentPaise > 0 && <Row k={prorated ? `Rent, ${i.billedDays} of ${i.monthDays} days` : "Monthly rent"} v={formatINR(i.rentPaise)} />}
      {i.maintenancePaise > 0 && <Row k="Maintenance" v={formatINR(i.maintenancePaise)} />}
      {i.depositPaise > 0 && <Row k="Security deposit (refundable)" v={formatINR(i.depositPaise)} />}
      {i.utilities.map((b) => <Row key={b.id} k={b.label} v={formatINR(b.amountPaise)} />)}
      {i.lateFeePaise > 0 && <Row k={lateFeeLabel(i)} v={<span className="font-semibold text-bad-fg">{formatINR(i.lateFeePaise)}</span>} />}
      {i.creditPaise > 0 && <Row k="Repair credit" v={<span className="font-semibold text-accent-foreground">−{formatINR(i.creditPaise)}</span>} />}
      {i.paidPaise > 0 && <Row k="Paid so far" v={<span className="text-accent-foreground">−{formatINR(i.paidPaise)}</span>} />}
      {i.pendingPaise > 0 && <Row k="Waiting for owner to confirm" v={formatINR(i.pendingPaise)} />}
      <Row k={i.status === "PAID" ? "Total paid" : "Left to pay"} v={formatINR(i.status === "PAID" ? i.totalPaise : i.outstandingPaise)} strong />
      {i.backdated && <p className="text-xs text-muted-foreground">This month was due before you accepted the lease, so it has no late fee and doesn&apos;t affect your HomeTrust score.</p>}
    </div>
  );
}

export function StatementTable({ s, limit }: { s: LeaseStatementDTO; limit?: number }) {
  const lines = limit ? s.lines.slice(0, limit) : s.lines;
  return (
    <Table className="min-w-[440px]">
      <TableHeader>
        <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent">
          <TableHead className="font-semibold text-muted-foreground">Date</TableHead>
          <TableHead className="font-semibold text-muted-foreground">Item</TableHead>
          <TableHead className="text-right font-semibold text-muted-foreground">Amount</TableHead>
          <TableHead className="text-right font-semibold text-muted-foreground">Balance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((l) => (
          <TableRow key={l.id}>
            <TableCell className="py-3 text-muted-foreground whitespace-nowrap">{fmtShort(l.date)}</TableCell>
            <TableCell className="whitespace-normal py-3">
              <div>{l.memo.split(" · ")[0]}</div>
              <div className="text-xs text-muted-foreground">{billingLabel(l.kind)}</div>
            </TableCell>
            <TableCell className={`tabular py-3 text-right ${l.amountPaise < 0 ? "text-accent-foreground" : ""}`}>{l.amountPaise < 0 ? `−${formatINR(-l.amountPaise)}` : formatINR(l.amountPaise)}</TableCell>
            <TableCell className="tabular py-3 text-right">{formatINR(l.balancePaise)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** "I paid the owner directly": the owner confirms it before it counts. */
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

/** Uploads a receipt (screenshot or PDF) for an invoice and returns its storage key. */
async function uploadProof(invoiceId: string, file: File) {
  if (!PROOF_TYPES.includes(file.type)) throw new Error("Attach a JPG, PNG, WebP screenshot or a PDF");
  if (file.size > MAX_PROOF_BYTES) throw new Error("The receipt must be under 5 MB");
  const up = await api<{ key: string; upload: { url: string; method: string; headers: Record<string, string> } }>(`/invoices/${invoiceId}/proof-upload-url`, {
    method: "POST",
    json: { contentType: file.type, sizeBytes: file.size },
  });
  await putFile(up.upload, file);
  return up.key;
}

/** Sends a payment made outside the app (with its receipt) for the owner to confirm. */
function useReportPayment(invoice: InvoiceDTO, onDone?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ proof, ...body }: { amountPaise: number; method: string; reference: string; paidOn: string; proof: File | null }) => {
      const proofKey = proof ? await uploadProof(invoice.id, proof) : undefined;
      return api(`/invoices/${invoice.id}/offline`, { method: "POST", json: { ...body, proofKey } });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["statement"] });
      onDone?.();
    },
  });
}

const fileFrom = (f: FormData, name: string) => {
  const v = f.get(name);
  return v instanceof File && v.size > 0 ? v : null;
};

export function OfflinePaymentForm({ invoice, onDone }: { invoice: InvoiceDTO; onDone?: () => void }) {
  const room = invoice.outstandingPaise - invoice.pendingPaise;
  const [method, setMethod] = useState<string>("UPI");
  const [formError, setFormError] = useState<string | null>(null);
  const m = useReportPayment(invoice, onDone);
  const needsProof = (PROOF_REQUIRED_METHODS as readonly string[]).includes(method);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const f = new FormData(e.currentTarget);
    const reference = String(f.get("reference") ?? "").trim();
    const proof = fileFrom(f, "proof");
    if (method === "UPI" && !UTR_RE.test(reference)) return setFormError("Enter the 12-digit UPI reference (UTR). Your UPI app shows it in the payment details.");
    if (needsProof && !proof) return setFormError("Attach a screenshot or PDF of the payment receipt.");
    m.mutate({ amountPaise: rupeesToPaise(Number(f.get("amount"))), method, reference, paidOn: String(f.get("paidOn")), proof });
  }
  if (room <= 0) return <p className="text-sm text-muted-foreground">Everything left on this invoice is already waiting for your owner to confirm.</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (₹)"><Input name="amount" type="number" min={1} step="1" max={room / 100} defaultValue={room / 100} required /></Field>
        <Field label="Paid by"><FormSelect name="method" value={method} onValueChange={(v) => setMethod(String(v))} options={OFFLINE_METHODS.map((v) => ({ value: v, label: billingLabel(v) }))} /></Field>
        <Field label={method === "UPI" ? "UPI reference (UTR)" : "Reference (UTR or cheque no.)"} hint={method === "UPI" ? "12 digits, in your UPI app's payment details" : "Helps your owner find it"}>
          <Input name="reference" maxLength={80} inputMode={method === "UPI" ? "numeric" : undefined} placeholder="e.g. 433912345678" required={method === "UPI"} />
        </Field>
        <Field label="Date paid"><Input name="paidOn" type="date" max={todayISO()} defaultValue={todayISO()} required /></Field>
        <Field label={needsProof ? "Receipt" : "Receipt (optional)"} hint="Screenshot or PDF of the payment, up to 5 MB">
          <Input name="proof" type="file" accept={PROOF_TYPES.join(",")} required={needsProof} />
        </Field>
      </div>
      {formError && <p className="text-sm font-medium text-bad-fg">{formError}</p>}
      <ErrorText error={m.error} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="outline" disabled={m.isPending}>{m.isPending ? "Sending…" : "Send to owner to confirm"}</Button>
        <span className="text-sm text-muted-foreground">It counts once your owner confirms they received it.</span>
      </div>
    </form>
  );
}

// ---------- Pay by UPI (straight to the owner's UPI ID) ----------
/** Standard UPI deep link: opens GPay, PhonePe, Paytm, BHIM... with payee, amount and note filled in. */
export function upiLink(payeeId: string, payeeName: string, amountPaise: number, note: string) {
  // pa stays unencoded (some UPI apps reject %40 for @); the server only accepts letters, digits, . _ - and one @.
  return `upi://pay?pa=${payeeId}&pn=${encodeURIComponent(payeeName)}&am=${(amountPaise / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note.slice(0, 50))}`;
}

export function PayByUpiButton({ invoice, size = "lg", className }: { invoice: InvoiceDTO; size?: "lg" | "default"; className?: string }) {
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const amount = invoice.outstandingPaise - invoice.pendingPaise;
  const upi = invoice.upi;
  const link = upi ? upiLink(upi.payeeId, upi.payeeName, amount, `Rent ${invoice.number}`) : "";
  const m = useReportPayment(invoice, () => setOpen(false));

  useEffect(() => {
    if (!open || !link) return;
    let live = true;
    QRCode.toDataURL(link, { margin: 1, width: 240, errorCorrectionLevel: "M" }).then((d) => live && setQr(d)).catch(() => live && setQr(null));
    return () => { live = false; };
  }, [open, link]);

  if (!upi || amount <= 0) return null;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const f = new FormData(e.currentTarget);
    const reference = String(f.get("utr") ?? "").trim();
    const proof = fileFrom(f, "proof");
    if (!UTR_RE.test(reference)) return setFormError("Enter the 12-digit UPI reference (UTR). Your UPI app shows it in the payment details.");
    if (!proof) return setFormError("Attach a screenshot of the payment receipt.");
    m.mutate({ amountPaise: amount, method: "UPI", reference, paidOn: String(f.get("paidOn")), proof });
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { m.reset(); setFormError(null); } }}>
        <DialogTrigger asChild><Button size={size} className={className}>Pay {formatINR(amount)} by UPI</Button></DialogTrigger>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pay {upi.payeeName} by UPI</DialogTitle>
            <DialogDescription>The money goes straight to your owner. Check the name your UPI app shows before you pay.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between rounded-xl bg-muted px-4 py-3">
              <span className="text-sm text-muted-foreground">{periodLabel(invoice)} · {invoice.number}</span>
              <span className="tabular font-display text-2xl font-bold">{formatINR(amount)}</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- data: URL, nothing to optimise */}
              {qr ? <img src={qr} alt={`UPI QR code to pay ${formatINR(amount)} to ${upi.payeeName}`} width={220} height={220} className="rounded-lg bg-white p-2" /> : <div className="size-[220px] animate-pulse rounded-lg bg-muted" />}
              <span className="text-center text-xs text-muted-foreground">Scan with any UPI app. The amount is filled in.</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild className="sm:hidden"><a href={link}>Open UPI app</a></Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { navigator.clipboard?.writeText(upi.payeeId).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}
              >
                {copied ? "Copied" : <>Copy UPI ID <span className="font-mono">{upi.payeeId}</span></>}
              </Button>
            </div>
            <form onSubmit={submit} className="flex flex-col gap-3 border-t pt-4">
              <div className="text-sm font-semibold">After paying, tell {upi.payeeName}</div>
              <Field label="UPI reference (UTR)" hint="12 digits, in your UPI app's payment details">
                <Input name="utr" inputMode="numeric" maxLength={12} placeholder="e.g. 433912345678" required />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Date paid"><Input name="paidOn" type="date" max={todayISO()} defaultValue={todayISO()} required /></Field>
                <Field label="Receipt screenshot"><Input name="proof" type="file" accept={PROOF_TYPES.join(",")} required /></Field>
              </div>
              {formError && <p className="text-sm font-medium text-bad-fg">{formError}</p>}
              <ErrorText error={m.error} />
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
                <Button type="submit" disabled={m.isPending}>{m.isPending ? "Sending…" : "I've paid, send to owner"}</Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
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
