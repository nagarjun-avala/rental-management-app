"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { billingLabel, formatINR, type InvoiceDTO, type InvoiceListDTO, type LeaseDTO, type LeaseStatementDTO } from "@/contracts";
import { Callout, Empty, Loading, Page, PageTitle, Panel, PanelTitle, Pill, toneFor } from "@/components/common";
import { fmtDate, fmtShort, InvoiceBreakdown, InvoicePill, OfflinePaymentForm, PayOnlineButton, periodLabel, StatementTable } from "@/components/billing";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

function Payments() {
  const leases = useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases") });
  const home = leases.data?.items.find((l) => l.status === "ACTIVE" || l.status === "NOTICE") ?? leases.data?.items.find((l) => l.status === "ENDED");
  const invoices = useQuery({
    queryKey: ["invoices", home?.id],
    queryFn: () => api<InvoiceListDTO>(`/invoices?leaseId=${home!.id}&pageSize=100`),
    enabled: !!home,
  });
  const statement = useQuery({ queryKey: ["statement", home?.id], queryFn: () => api<LeaseStatementDTO>(`/leases/${home!.id}/statement`), enabled: !!home });
  const [pick, setPick] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  if (leases.isLoading) return <Page narrow><Loading /></Page>;
  if (!home) {
    return (
      <Page narrow>
        <PageTitle title="Rent and payments" />
        <Empty>Invoices appear here once you accept a lease.</Empty>
      </Page>
    );
  }
  const all = invoices.data?.items ?? [];
  // Oldest unpaid first: that's what to pay next.
  const open = all.filter((i) => i.status === "ISSUED" || i.status === "PARTLY_PAID").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const current: InvoiceDTO | undefined = open.find((i) => i.id === pick) ?? open[0];
  const owed = open.reduce((s, i) => s + i.outstandingPaise, 0);

  return (
    <Page>
      <PageTitle
        title="Rent and payments"
        sub={`${home.property.title} · Owner ${home.owner.name} · Rent due on day ${home.rentDueDay} of each month`}
        action={open.length > 0 ? <Pill tone={open.some((i) => i.displayStatus === "OVERDUE") ? "bad" : "info"}>{formatINR(owed)} to pay</Pill> : <Pill tone="good">All paid</Pill>}
      />
      {invoices.isLoading ? (
        <Loading />
      ) : current ? (
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[1.5_1_460px] flex-col gap-5">
            <Panel className="gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">{periodLabel(current)}</h2>
                  <div className="text-sm text-muted-foreground">{current.number} · Due {fmtDate(current.dueDate)}</div>
                </div>
                <InvoicePill i={current} />
              </div>
              <InvoiceBreakdown i={current} />
              {current.displayStatus === "OVERDUE" && home.lateFeePerDayPaise > 0 && (
                <Callout>A late fee of {formatINR(home.lateFeePerDayPaise)} a day applies after {home.lateFeeGraceDays} days of grace, as agreed in your lease.</Callout>
              )}
            </Panel>
            {open.length > 1 && (
              <Panel className="gap-2">
                <PanelTitle sub="Pick one to pay">Unpaid invoices</PanelTitle>
                {open.map((i) => (
                  <button
                    key={i.id}
                    onClick={() => { setPick(i.id); setOffline(false); }}
                    className={cn("flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left hover:bg-muted", i.id === current.id && "border-2 border-primary bg-accent text-accent-foreground")}
                  >
                    <span><span className="font-semibold">{periodLabel(i)}</span><span className="block text-sm text-muted-foreground">Due {fmtShort(i.dueDate)}</span></span>
                    <span className="flex items-center gap-3"><span className="tabular font-semibold">{formatINR(i.outstandingPaise)}</span><InvoicePill i={i} /></span>
                  </button>
                ))}
              </Panel>
            )}
            <Panel className="gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">Paid your owner directly?</h2>
                {!offline && <Button variant="outline" onClick={() => setOffline(true)}>Record a payment</Button>}
              </div>
              <p className="text-sm text-muted-foreground">Cash, UPI to their number or a bank transfer: record it here and your owner confirms it. Payments made online through HomeLedger don&apos;t need this.</p>
              {offline && <OfflinePaymentForm invoice={current} onDone={() => setOffline(false)} />}
            </Panel>
          </div>
          <Panel className="flex-[1_1_320px]">
            <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">You pay now</div>
            <div className="tabular font-display text-5xl font-bold leading-none">{formatINR(current.outstandingPaise - current.pendingPaise)}</div>
            {current.onlinePayable ? (
              <>
                <PayOnlineButton invoice={current} className="w-full" />
                <div className="text-[13px] text-muted-foreground">UPI, cards, net banking and wallets through Razorpay. The money goes straight to {home.owner.name}&apos;s verified bank account.</div>
              </>
            ) : (
              <Callout tone="muted">{home.owner.name} hasn&apos;t set up online rent collection yet. Pay them directly and record the payment on the left.</Callout>
            )}
            <Callout>Paying on or before the due date counts as on time for your HomeTrust payment record.</Callout>
          </Panel>
        </div>
      ) : (
        <Callout>You&apos;re all paid up. The next invoice is issued a week before it&apos;s due.</Callout>
      )}

      <Panel>
        <PanelTitle sub="Every invoice on this lease">Invoices</PanelTitle>
        {all.length ? (
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:font-semibold [&>th]:text-muted-foreground">
                <TableHead className="pl-0">Invoice</TableHead><TableHead>Due</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Payments</TableHead><TableHead className="pr-0 text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {all.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="py-3 pl-0 whitespace-normal"><div className="font-semibold">{periodLabel(i)}</div><div className="text-[13px] text-muted-foreground">{i.number}</div></TableCell>
                  <TableCell className="py-3 whitespace-nowrap">{fmtShort(i.dueDate)}</TableCell>
                  <TableCell className="tabular py-3 text-right">{formatINR(i.totalPaise)}</TableCell>
                  <TableCell className="py-3 whitespace-normal text-[13px] text-muted-foreground">
                    {i.payments.filter((p) => p.status !== "CREATED").map((p) => (
                      <div key={p.id} className="flex items-center gap-2">
                        <span className="tabular">{formatINR(p.amountPaise)}</span>
                        <span>{p.method ? billingLabel(p.method) : billingLabel(p.channel)}{p.paidAt ? `, ${fmtShort(p.paidAt)}` : ""}</span>
                        <Pill tone={toneFor(p.status)} className="px-1.5 py-0.5 text-[11px]">{billingLabel(p.status)}</Pill>
                      </div>
                    ))}
                  </TableCell>
                  <TableCell className="py-3 pr-0 text-right"><InvoicePill i={i} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Empty>No invoices yet. Your first one is issued a week before rent is due.</Empty>
        )}
      </Panel>

      {statement.data && statement.data.lines.length > 0 && (
        <Panel>
          <PanelTitle sub={`Balance ${formatINR(statement.data.balancePaise)}`}>Statement</PanelTitle>
          <StatementTable s={statement.data} />
        </Panel>
      )}
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Payments />
    </RequireAuth>
  );
}
