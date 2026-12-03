"use client";
import { useQuery } from "@tanstack/react-query";
import { formatINR, type LeaseDTO } from "@/contracts";
import { Button, Callout, Card, Page, PageTitle, Row, SampleTag } from "@/components/ui";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";

const month = new Date().toLocaleDateString("en-IN", { month: "long" });

function Pay() {
  const leases = useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases") });
  const home = leases.data?.items.find((l) => l.status === "ACTIVE" || l.status === "NOTICE");
  const rent = home?.rentPaise ?? 3000000;
  const maint = home?.maintenancePaise ?? 0;
  const credit = 150000;
  const net = rent + maint - credit;

  return (
    <Page narrow>
      <PageTitle
        title={`Pay ${month} rent`}
        sub={home ? `${home.property.title} · Owner ${home.owner.name} · Due on day ${home.rentDueDay}` : "Lakeview Residency 304 · Owner Meera Iyer · Due Saturday 5 December"}
        action={<SampleTag phase={2} />}
      />
      <Callout tone="muted">Rent invoices and online payments arrive in Phase 2. This page shows how it will work{home ? ", using your lease's rent" : ""}. Nothing is charged.</Callout>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[1.5_1_460px] flex-col gap-5">
          <Card className="gap-1.5">
            <h2 className="mb-2 font-display text-xl font-bold">Invoice</h2>
            <Row k="Monthly rent" v={formatINR(rent)} />
            {maint > 0 && <Row k="Maintenance" v={formatINR(maint)} />}
            <Row k="Repair credit, geyser (sample)" v={<span className="font-semibold text-tintfg">−{formatINR(credit)}</span>} />
            <Row k="Net due" v={formatINR(net)} strong />
          </Card>
          <fieldset className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-surface p-7">
            <legend className="px-2 font-display text-xl font-bold">Payment method</legend>
            <label className="flex min-h-11 items-center gap-3 rounded-xl border-2 border-primary bg-tint px-4 py-3.5 text-tintfg">
              <input type="radio" name="pm" defaultChecked className="size-[18px]" /><span className="font-semibold">UPI</span><span className="ml-auto text-sm">yourname@okbank</span>
            </label>
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-4 py-3.5"><input type="radio" name="pm" className="size-[18px]" /><span className="font-semibold">Debit or credit card</span></label>
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-4 py-3.5"><input type="radio" name="pm" className="size-[18px]" /><span className="font-semibold">Net banking</span></label>
            <label className="flex items-start gap-3 pt-2">
              <input type="checkbox" defaultChecked className="mt-[3px] size-[18px]" />
              <span><span className="font-semibold">Pay automatically every month</span><br /><span className="text-sm text-muted">Charged a day before the due date. Any repair credit is applied first. You can switch this off at any time.</span></span>
            </label>
          </fieldset>
        </div>
        <Card as="aside" className="flex-[1_1_320px]">
          <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted">You pay today</div>
          <div className="tabular font-display text-5xl font-bold leading-none">{formatINR(net)}</div>
          <Button size="lg" disabled title="Online payments arrive in Phase 2">Pay {formatINR(net)} with UPI</Button>
          <Callout>Paying on or before the due date counts as on time and adds to your Payment reliability score.</Callout>
          <div className="text-[13px] text-muted">Money goes to the owner&apos;s verified account. A receipt for HRA proof is saved to your documents after payment.</div>
        </Card>
      </div>
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Pay />
    </RequireAuth>
  );
}
