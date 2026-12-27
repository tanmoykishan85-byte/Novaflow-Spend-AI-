import { loadLeads, PLAN_NAMES, planPrice, type Plan } from "@/lib/leads";
import type { CurrencyCode } from "@/lib/currency";

export const TRIAL_DAYS = 15;
const DAY_MS = 86_400_000;
const KEY = "leakguard_trial";

// Fill these in with your real billing details to enable the UPI QR, Razorpay link and WhatsApp support number.
export const BILLING = {
  upiId: "",
  payeeName: "Novaflow Spend AI",
  razorpayLink: "",
  whatsapp: "",
};

export type TrialRecord = {
  plan: Plan;
  startedAt: string;
  currency: CurrencyCode;
  name?: string;
  company?: string;
  phone?: string;
};

export type TrialStatus = TrialRecord & {
  daysLeft: number;
  expired: boolean;
  endsAt: Date;
  price: number;
};

export function saveTrial(t: TrialRecord) {
  localStorage.setItem(KEY, JSON.stringify(t));
}

function readTrial(): TrialRecord | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as TrialRecord | null;
    if (v && typeof v.startedAt === "string" && !Number.isNaN(Date.parse(v.startedAt))) return v;
  } catch {
    /* fall through */
  }
  return null;
}

export function getTrialStatus(now = Date.now(), currency: CurrencyCode = "INR"): TrialStatus {
  let t = readTrial();
  if (!t) {
    const lead = loadLeads()[0] as
      { plan?: string; createdAt: string; currency?: CurrencyCode } | undefined;
    const plan: Plan = (PLAN_NAMES as readonly string[]).includes(lead?.plan ?? "")
      ? (lead?.plan as Plan)
      : "Growth";
    t = lead
      ? { plan, startedAt: lead.createdAt, currency: lead.currency ?? currency }
      : { plan: "Growth", startedAt: new Date(now).toISOString(), currency };
    saveTrial(t);
  }
  const start = Date.parse(t.startedAt);
  const endsAt = new Date(start + TRIAL_DAYS * DAY_MS);
  const remainingMs = endsAt.getTime() - now;
  return {
    ...t,
    endsAt,
    expired: remainingMs <= 0,
    daysLeft: Math.max(0, Math.ceil(remainingMs / DAY_MS)),
    price: planPrice(t.plan, t.currency ?? currency),
  };
}

export function upiUri(amount: number, note: string) {
  const p = new URLSearchParams({
    pa: BILLING.upiId,
    pn: BILLING.payeeName,
    am: amount.toFixed(2),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${p.toString()}`;
}
