"use client";
import { Button, Callout, Card, Field, Input, Page, PageTitle, Pill, SampleTag, Textarea, cx } from "@/components/ui";
import { RequireAuth } from "@/lib/auth";
import { DEMO_TICKET_STEPS } from "@/lib/demo";

function Maintenance() {
  return (
    <Page>
      <PageTitle title="Maintenance" sub="Ask the owner to fix something, or record a repair you already paid for." action={<SampleTag phase={3} />} />
      <Callout tone="muted">Tickets and tenant-paid repairs arrive in Phase 3. The forms below are a preview and don&apos;t send anything yet.</Callout>
      <div className="flex flex-wrap items-stretch gap-6">
        <Card className="flex-[1_1_480px]">
          <div><h2 className="font-display text-[22px] font-bold">Raise a ticket</h2><div className="text-sm text-muted">The owner fixes it and pays for it.</div></div>
          <Field label="What needs fixing"><Input defaultValue="Plumbing, kitchen tap" /></Field>
          <fieldset className="flex flex-wrap gap-3">
            <legend className="mb-1.5 text-[13px] text-muted">How urgent is it</legend>
            <label className="flex min-h-11 flex-[1_1_180px] items-center gap-2.5 rounded-[10px] border-2 border-primary bg-tint px-3.5 py-3 text-tintfg"><input type="radio" name="u" defaultChecked className="size-[18px]" /> Normal, within 24 hours</label>
            <label className="flex min-h-11 flex-[1_1_180px] items-center gap-2.5 rounded-[10px] border border-line px-3.5 py-3"><input type="radio" name="u" className="size-[18px]" /> Urgent, within 4 hours</label>
          </fieldset>
          <Field label="Describe the problem"><Textarea rows={4} defaultValue="The cold tap under the kitchen sink drips all day and has started to leave a wet patch on the cabinet floor." /></Field>
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-line p-3.5 text-sm text-muted"><Button variant="secondary" disabled>Add photos</Button>Photos help the owner send the right person.</div>
          <Button size="lg" disabled title="Arrives in Phase 3">Send ticket to owner</Button>
        </Card>
        <Card className="flex-[1_1_480px]">
          <div><h2 className="font-display text-[22px] font-bold">Log a repair you paid for</h2><div className="text-sm text-muted">The owner approves the bill, then the amount comes off your next rent.</div></div>
          <Field label="What was repaired"><Input defaultValue="Bathroom door lock replaced" /></Field>
          <div className="flex flex-wrap gap-3">
            <Field label="Amount you paid" className="flex-[1_1_160px]"><Input defaultValue="₹1,200" /></Field>
            <Field label="Date paid" className="flex-[1_1_160px]"><Input type="date" defaultValue="2026-12-02" /></Field>
          </div>
          <Field label="Who did the work"><Input defaultValue="Shree Hardware and Locks" /></Field>
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-line p-3.5 text-sm text-muted"><Button variant="secondary" disabled>Upload bill</Button>A bill is required.</div>
          <Callout>If approved, ₹1,200 comes off your next rent. Credit is capped at 30% of one month&apos;s rent per lease.</Callout>
          <Button size="lg" disabled title="Arrives in Phase 3">Send bill for approval</Button>
        </Card>
      </div>
      <Card className="gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Kitchen tap leaking</h2>
          <Pill tone="good">In progress</Pill>
        </div>
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-4">
          {DEMO_TICKET_STEPS.map((s) => (
            <li key={s.title} className="flex min-w-0 flex-col gap-1.5">
              <div className={cx("h-1.5 rounded-[3px]", s.done ? "bg-primary" : "bg-surface2")} />
              <div className={cx("font-semibold", !s.done && "text-muted")}>{s.title}</div>
              <div className="text-[13px] text-muted">{s.meta}</div>
            </li>
          ))}
        </ol>
      </Card>
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Maintenance />
    </RequireAuth>
  );
}
