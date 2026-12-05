/**
 * Sample data for screens whose features arrive in later phases
 * (Phase 2 payments, Phase 3 maintenance, Phase 4 HomeTrust score).
 * Every screen that uses it shows a "Sample data" tag.
 */
import type { Tone } from "@/components/common";

export const DEMO_SCORE = 782;
export const TENANT_CATEGORIES = [
  { name: "Payment reliability", weight: "30%", val: 96, signals: "10 of 11 payments on time, 1 day late in October" },
  { name: "Property care", weight: "15%", val: 88, signals: "Clean move-in and mid-term inspections, 1 verified repair" },
  { name: "Tenancy stability", weight: "15%", val: 74, signals: "8 months in this home, 2 earlier tenancies completed" },
  { name: "Conduct and disputes", weight: "10%", val: 91, signals: "No complaints, no disputes" },
  { name: "Affordability", weight: "10%", val: 72, signals: "Rent is 31% of verified income" },
  { name: "Verification", weight: "10%", val: 100, signals: "ID, employer and 2 references verified" },
  { name: "Owner ratings", weight: "10%", val: 84, signals: "4.6 average from 3 owners" },
];
export const OWNER_CATEGORIES = [
  { name: "Maintenance response", weight: "25%" },
  { name: "Expense reimbursement", weight: "15%" },
  { name: "Listing honesty", weight: "15%" },
  { name: "Deposit return", weight: "15%" },
  { name: "Tenant ratings", weight: "15%" },
  { name: "Compliance and KYC", weight: "10%" },
  { name: "Tenant retention", weight: "5%" },
];

export const DEMO_TICKETS: { title: string; meta: string; status: string; tone: Tone }[] = [
  { title: "Kitchen tap leaking", meta: "Raised 28 Nov · Plumber visits Fri 4 Dec", status: "In progress", tone: "info" },
  { title: "Geyser repair, paid by you", meta: "₹1,500 · Bill uploaded 22 Nov · Approved 24 Nov", status: "Credit applied", tone: "good" },
  { title: "Bedroom window latch", meta: "Raised 14 Nov · Closed 18 Nov", status: "Resolved", tone: "muted" },
];

export const DEMO_LEDGER: { date: string; item: string; amount: string; status: string; tone: Tone }[] = [
  { date: "5 Nov", item: "Rent, November", amount: "₹30,000", status: "On time", tone: "good" },
  { date: "24 Nov", item: "Repair credit, geyser", amount: "−₹1,500", status: "Approved", tone: "info" },
  { date: "6 Oct", item: "Rent, October", amount: "₹30,000", status: "1 day late", tone: "warn" },
  { date: "5 Sep", item: "Rent, September", amount: "₹30,000", status: "On time", tone: "good" },
  { date: "5 Aug", item: "Rent, August", amount: "₹30,000", status: "On time", tone: "good" },
];

export const DEMO_TICKET_STEPS = [
  { title: "Raised", meta: "28 Nov, 6:15 pm", done: true },
  { title: "Acknowledged", meta: "29 Nov, 9:02 am · 15 hours", done: true },
  { title: "Vendor assigned", meta: "29 Nov · Ravi Plumbing, visits Fri 4 Dec", done: true },
  { title: "Fixed", meta: "Waiting for the visit", done: false },
  { title: "Rate the owner", meta: "Opens when you confirm it is fixed", done: false },
];

export const DEMO_SCORE_HISTORY = { months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], vals: [731, 736, 740, 745, 751, 755, 760, 766, 770, 768, 776, 782] };

export const DEMO_EVENTS: { pts: string; title: string; meta: string; up: boolean }[] = [
  { pts: "+3", title: "Rent paid on time", meta: "5 Nov · Payment reliability", up: true },
  { pts: "+2", title: "Repair bill verified and approved", meta: "24 Nov · Property care", up: true },
  { pts: "+2", title: "Owner rated the ticket close 5 of 5", meta: "18 Nov · Owner ratings", up: true },
  { pts: "−2", title: "Rent paid 1 day late", meta: "6 Oct · Payment reliability", up: false },
  { pts: "+3", title: "Lease month 8 completed", meta: "1 Dec · Tenancy stability", up: true },
];
