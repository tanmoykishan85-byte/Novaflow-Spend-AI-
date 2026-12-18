import { CURRENCIES, formatMoney, regional, type CurrencyCode } from "./currency";

export type Alert = {
  type: "vendor" | "duplicate" | "loss" | "waste";
  title: string;
  detail: string;
  amount: number;
};

/** Format an INR-base amount in the active currency. */
export function money(amount: number, currency: CurrencyCode): string {
  return formatMoney(amount, currency);
}

// Backwards-compatible INR formatter.
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export const kpis = {
  spend: 1245000,
  wasteful: 118500,
  losses: 24200,
  runway: 7.4,
};

// INR (India) content
const inrAlerts: Alert[] = [
  {
    type: "vendor",
    title: "Vendor Alert: Packaging Supplier X increased rate by 14%",
    detail: "Corrugated boxes rate up from ₹18.2 to ₹20.7/unit since October.",
    amount: 32000,
  },
  {
    type: "duplicate",
    title: "Duplicate Bill Detected: ₹18,500 paid twice to Logistics Partner",
    detail: "Invoice #SFX-2291 from Swift Freight paid on 4 Nov and 11 Nov.",
    amount: 18500,
  },
  {
    type: "loss",
    title: "Direct Loss: ₹9,200 in GST late fees",
    detail: "GSTR-3B for Sep & Oct filed after the due date.",
    amount: 9200,
  },
  {
    type: "waste",
    title: "Unused software seats: 9 Zoho & Canva licences idle",
    detail: "No logins in 60+ days across Pune and Delhi branches.",
    amount: 14800,
  },
  {
    type: "loss",
    title: "Bank penalty: cheque bounce & low balance charges",
    detail: "HDFC current account — 3 incidents this month.",
    amount: 6500,
  },
  {
    type: "vendor",
    title: "Electricity bill up 22% at Gurugram warehouse",
    detail: "Demand charges exceeded sanctioned load twice.",
    amount: 11400,
  },
];

const inrTips = [
  {
    tip: "Renegotiate packaging contract or switch to 2nd quoted supplier (Om Packers)",
    saving: 32000,
  },
  { tip: "Recover duplicate payment from Swift Freight via debit note", saving: 18500 },
  { tip: "Set auto-reminders 5 days before GST due dates", saving: 9200 },
  { tip: "Cancel 9 idle SaaS licences and move to annual billing", saving: 14800 },
  { tip: "Consolidate courier spend with one partner for volume discount", saving: 21000 },
  { tip: "Apply for revised sanctioned load at Gurugram warehouse", saving: 11400 },
];

const inrCategories = [
  { name: "Raw Material & Packaging", amount: 486000 },
  { name: "Salaries & Contractors", amount: 342000 },
  { name: "Logistics & Freight", amount: 168000 },
  { name: "Rent & Utilities", amount: 124000 },
  { name: "Software & Subscriptions", amount: 58000 },
  { name: "Marketing", amount: 47000 },
  { name: "Bank, Taxes & Penalties", amount: 20000 },
];

// Global (USD/EUR/GBP) content — same INR-base amounts, regional narrative
const globalAlerts: Alert[] = [
  {
    type: "vendor",
    title: "Vendor Alert: Packaging Co. increased rate by 14%",
    detail: "Corrugated boxes up from $0.22 to $0.25/unit since October.",
    amount: 32000,
  },
  {
    type: "duplicate",
    title: "Duplicate Bill Detected: paid twice to Swift Logistics",
    detail: "Invoice #SFX-2291 paid on 4 Nov and 11 Nov.",
    amount: 18500,
  },
  {
    type: "loss",
    title: "Direct Loss: VAT/Sales Tax late filing penalties",
    detail: "VAT returns for Sep & Oct filed after the due date.",
    amount: 9200,
  },
  {
    type: "waste",
    title: "Unused software seats: 9 QuickBooks & Canva licences idle",
    detail: "No logins in 60+ days across Austin and Berlin offices.",
    amount: 14800,
  },
  {
    type: "loss",
    title: "Bank penalty: overdraft & low balance charges",
    detail: "Business checking account — 3 incidents this month.",
    amount: 6500,
  },
  {
    type: "vendor",
    title: "Electricity bill up 22% at London warehouse",
    detail: "Demand charges exceeded contracted load twice.",
    amount: 11400,
  },
];

const globalTips = [
  {
    tip: "Renegotiate packaging contract or switch to 2nd quoted supplier (Omega Supplies)",
    saving: 32000,
  },
  { tip: "Recover duplicate payment from Swift Logistics via credit note", saving: 18500 },
  { tip: "Set auto-reminders 5 days before VAT/Sales Tax due dates", saving: 9200 },
  { tip: "Cancel 9 idle SaaS licences and move to annual billing", saving: 14800 },
  { tip: "Consolidate courier spend with one partner for volume discount", saving: 21000 },
  { tip: "Apply for revised contracted load at London warehouse", saving: 11400 },
];

const globalCategories = [
  { name: "Raw Material & Packaging", amount: 486000 },
  { name: "Salaries & Contractors", amount: 342000 },
  { name: "Logistics & Freight", amount: 168000 },
  { name: "Rent & Utilities", amount: 124000 },
  { name: "Software & Subscriptions", amount: 58000 },
  { name: "Marketing", amount: 47000 },
  { name: "Bank, Taxes & Penalties", amount: 20000 },
];

export function getDemoData(currency: CurrencyCode) {
  const r = regional(currency);
  const isInr = currency === "INR";
  return {
    alerts: isInr ? inrAlerts : globalAlerts,
    tips: isInr ? inrTips : globalTips,
    categories: isInr ? inrCategories : globalCategories,
    region: r,
  };
}

export function answer(q: string, currency: CurrencyCode = "INR"): string {
  const s = q.toLowerCase();
  const m = (n: number) => formatMoney(n, currency);
  const r = regional(currency);
  if (/(lose|lost|loss|most money|leak)/.test(s))
    return `Your biggest leak this month is the Packaging Supplier X rate hike — ${m(32000)} extra. Next are the duplicate Swift Freight payment (${m(18500)}) and idle software licences (${m(14800)}). Together, direct losses and wasteful spend total ${m(142700)}.`;
  if (/(vendor|supplier|hike|price)/.test(s))
    return `2 vendors raised prices: Packaging Supplier X (+14%, ${m(32000)} extra) and the ${r.branchExamples[2]} electricity bill (+22%, ${m(11400)}). I suggest asking Omega Supplies for a counter-quote — they were 9% cheaper last quarter.`;
  if (/(gst|vat|tax|penalt|fee)/.test(s))
    return `You paid ${m(9200)} in ${r.tax} late fees and ${m(6500)} in bank penalties. Turning on due-date reminders would have avoided all of it.`;
  if (/(runway|burn|cash)/.test(s))
    return `At your current net burn of about ${m(410000)}/month, you have 7.4 months of cash runway. Fixing the top 3 leaks adds roughly 0.4 months.`;
  if (/(save|saving|cut|reduce)/.test(s))
    return `Following all 6 recommendations could save about ${m(106900)} per month — roughly ${m(1280000)} a year. Start with the packaging contract and the duplicate freight refund.`;
  if (/(duplicate|twice)/.test(s))
    return `One duplicate found: Invoice #SFX-2291 (${m(18500)}) from Swift Freight was paid on 4 Nov and again on 11 Nov. Raise a credit note to recover it.`;
  if (/(branch|office|location)/.test(s))
    return `${r.branchExamples[2]} warehouse has the highest spend growth (+11% MoM), mostly from electricity and freight. ${r.branchExamples[0]} is stable; ${r.branchExamples[1]} has 5 idle software seats.`;
  return `Total spend this month is ${m(kpis.spend)}. I found ${m(kpis.wasteful)} in wasteful spend and ${m(kpis.losses)} in direct losses. Ask me about vendors, ${r.tax} penalties, savings, runway or branches.`;
}

import type { Analysis } from "./analyze";
export const sampleAnalysis: Analysis = {
  source: "Sample_Company_Tally_Nov2026.xlsx",
  rowCount: 2847,
  spend: kpis.spend,
  wasteful: kpis.wasteful,
  losses: kpis.losses,
  runway: kpis.runway,
  alerts: inrAlerts,
  tips: inrTips,
  categories: inrCategories,
  duplicateCount: 1,
  topVendors: [
    { name: "Packaging Supplier X", amount: 262000 },
    { name: "Swift Freight", amount: 118000 },
  ],
};

/** Region-aware sample analysis for the dashboard. */
export function getSampleAnalysis(currency: CurrencyCode): Analysis {
  const data = getDemoData(currency);
  return {
    source: data.region.sampleFile,
    rowCount: 2847,
    spend: kpis.spend,
    wasteful: kpis.wasteful,
    losses: kpis.losses,
    runway: kpis.runway,
    alerts: data.alerts,
    tips: data.tips,
    categories: data.categories,
    duplicateCount: 1,
    topVendors: [
      { name: data.region.vendorExamples[0] ?? "Primary Supplier", amount: 262000 },
      { name: data.region.vendorExamples[1] ?? "Logistics Partner", amount: 118000 },
    ],
  };
}
