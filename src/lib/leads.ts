import { z } from "zod";
import { CURRENCIES, type CurrencyCode } from "./currency";

export const PLAN_NAMES = ["Starter", "Growth", "Business Pro"] as const;
export type Plan = (typeof PLAN_NAMES)[number];

export function planPrice(plan: Plan, currency: CurrencyCode): number {
  const p = CURRENCIES[currency].prices;
  switch (plan) {
    case "Starter":
      return p.starter;
    case "Growth":
      return p.growth;
    case "Business Pro":
      return p.business;
  }
}

export function planLabel(plan: Plan, currency: CurrencyCode): string {
  return `${plan}`;
}

/** Backwards-compatible PLANS array (display strings in INR) used by legacy UI. */
export const PLANS = PLAN_NAMES;

export const leadSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  company: z.string().trim().min(2, "Please enter your company name").max(120),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().min(8, "Enter a valid phone number").max(15)),
  plan: z.enum(PLAN_NAMES),
});

export type Lead = {
  name: string;
  company: string;
  phone: string;
  plan: string;
  currency: CurrencyCode;
  createdAt: string;
};

const KEY = "leakguard_leads";

export function loadLeads(): Lead[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? (v as Lead[]) : [];
  } catch {
    return [];
  }
}

export function saveLead(l: Lead) {
  localStorage.setItem(KEY, JSON.stringify([l, ...loadLeads()]));
  if (typeof window !== "undefined") {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "lead", lead: l }),
    }).catch(() => {});
  }
}

export function waLink(phone: string, message?: string) {
  let digits = phone.replace(/\D/g, "");
  // Default to India country code if number looks like a 10-digit Indian mobile.
  if (digits.length === 10 && /^[6-9]/.test(digits)) digits = `91${digits}`;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}
