"use client";
import { useQuery } from "@tanstack/react-query";
import { formatINR, type LeaseDTO } from "@/contracts";
import { Callout, Panel, Page, PageTitle, Row, SampleTag } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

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
          <Panel className="gap-1.5">
            <h2 className="mb-2 font-display text-xl font-bold">Invoice</h2>
            <Row k="Monthly rent" v={formatINR(rent)} />
            {maint > 0 && <Row k="Maintenance" v={formatINR(maint)} />}
            <Row k="Repair credit, geyser (sample)" v={<span className="font-semibold text-accent-foreground">−{formatINR(credit)}</span>} />
            <Row k="Net due" v={formatINR(net)} strong />
          </Panel>
          <Panel className="gap-3">
            <h2 id="pm-label" className="font-display text-xl font-bold">Payment method</h2>
            <RadioGroup name="pm" defaultValue="upi" aria-labelledby="pm-label" className="gap-3">
              {[["upi", "UPI", "yourname@okbank"], ["card", "Debit or credit card", ""], ["netbanking", "Net banking", ""]].map(([v, t, note]) => (
                <Label key={v} className="min-h-11 gap-3 rounded-xl border px-4 py-3.5 text-[15px] has-[[data-state=checked]]:border-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent has-[[data-state=checked]]:text-accent-foreground">
                  <RadioGroupItem value={v} className="size-[18px]" /><span className="font-semibold">{t}</span>{note && <span className="ml-auto text-sm font-normal">{note}</span>}
                </Label>
              ))}
            </RadioGroup>
            <Label className="items-start gap-3 pt-2 text-[15px] font-normal leading-normal">
              <Checkbox defaultChecked className="mt-[3px] size-[18px]" />
              <span><span className="font-semibold">Pay automatically every month</span><br /><span className="text-sm text-muted-foreground">Charged a day before the due date. Any repair credit is applied first. You can switch this off at any time.</span></span>
            </Label>
          </Panel>
        </div>
        <Panel className="flex-[1_1_320px]">
          <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">You pay today</div>
          <div className="tabular font-display text-5xl font-bold leading-none">{formatINR(net)}</div>
          <Button size="lg" disabled title="Online payments arrive in Phase 2">Pay {formatINR(net)} with UPI</Button>
          <Callout>Paying on or before the due date counts as on time and adds to your Payment reliability score.</Callout>
          <div className="text-[13px] text-muted-foreground">Money goes to the owner&apos;s verified account. A receipt for HRA proof is saved to your documents after payment.</div>
        </Panel>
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
