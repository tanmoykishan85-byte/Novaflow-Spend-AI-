// Global currency & regional context system for Vexora AI.
// Amounts in demo/analyze data are stored as INR base numbers; formatMoney()
// converts and formats them for the active currency. Plan prices are explicit
// per currency (regional SaaS pricing, not FX-converted).

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";

export type Currency = {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  name: string;
  flag: string;
  /** Explicit monthly plan prices in this currency (regional pricing). */
  prices: { starter: number; growth: number; business: number };
  /** FX rate applied to INR-base demo amounts to display in this currency. */
  rate: number;
  /** Fraction digits when formatting money in this currency. */
  digits: number;
};

export const CURRENCIES: Record<CurrencyCode, Currency> = {
  INR: {
    code: "INR",
    symbol: "₹",
    locale: "en-IN",
    name: "Indian Rupee",
    flag: "🇮🇳",
    prices: { starter: 1499, growth: 5999, business: 14999 },
    rate: 1,
    digits: 0,
  },
  USD: {
    code: "USD",
    symbol: "$",
    locale: "en-US",
    name: "US Dollar",
    flag: "🇺🇸",
    prices: { starter: 29, growth: 79, business: 199 },
    rate: 0.012,
    digits: 0,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    locale: "de-DE",
    name: "Euro",
    flag: "🇪🇺",
    prices: { starter: 27, growth: 73, business: 185 },
    rate: 0.0111,
    digits: 0,
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    locale: "en-GB",
    name: "British Pound",
    flag: "🇬🇧",
    prices: { starter: 23, growth: 63, business: 159 },
    rate: 0.00943,
    digits: 0,
  },
};

export const CURRENCY_ORDER: CurrencyCode[] = ["INR", "USD", "EUR", "GBP"];

const STORAGE_KEY = "vexora_currency";

/** Auto-detect currency from browser timezone/language, with persisted override. */
export function detectCurrency(): CurrencyCode {
  if (typeof localStorage !== "undefined") {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved in CURRENCIES) return saved as CurrencyCode;
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const lang = (typeof navigator !== "undefined" ? navigator.language : "en-US") || "en-US";
    const tzLower = tz.toLowerCase();
    const langLower = lang.toLowerCase();
    if (
      tzLower.includes("calcutta") ||
      tzLower.includes("kolkata") ||
      langLower.includes("en-in") ||
      langLower.endsWith("-in")
    ) {
      return "INR";
    }
    if (langLower.includes("en-gb") || tzLower.includes("london")) return "GBP";
    if (
      /^(de|fr|es|it|nl|pt|el|fi|sv|pl|cs|sk|hu|ro|bg|hr|sl|lt|lv|et)-/.test(langLower) ||
      tzLower.includes("paris") ||
      tzLower.includes("berlin")
    ) {
      return "EUR";
    }
  } catch {
    /* ignore */
  }
  return "USD";
}

export function saveCurrency(code: CurrencyCode) {
  if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, code);
}

/** Convert an INR-base amount into the target currency and format it.
 *  Use for sample/demo data whose amounts are stored in INR. */
export function formatMoney(amount: number, currency: CurrencyCode): string {
  const c = CURRENCIES[currency];
  const converted = currency === "INR" ? amount : Math.round(amount * c.rate * 100) / 100;
  return new Intl.NumberFormat(c.locale, {
    style: "currency",
    currency: c.code,
    maximumFractionDigits: c.digits,
    minimumFractionDigits: 0,
  }).format(converted);
}

/** Format an amount that is already in the target currency (no conversion).
 *  Use for plan prices and amounts read from an uploaded file. */
export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const c = CURRENCIES[currency];
  return new Intl.NumberFormat(c.locale, {
    style: "currency",
    currency: c.code,
    maximumFractionDigits: c.digits,
    minimumFractionDigits: 0,
  }).format(amount);
}

/** Format a number with grouping for the active locale (no currency symbol). */
export function formatNumber(n: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(CURRENCIES[currency].locale).format(Math.round(n));
}

// ---------------------------------------------------------------------------
// Regional context: accounting software, tax regime, demo narrative.
// ---------------------------------------------------------------------------

export type Region = "IN" | "GLOBAL";

export function regionOf(currency: CurrencyCode): Region {
  return currency === "INR" ? "IN" : "GLOBAL";
}

export type RegionalContent = {
  region: Region;
  accounting: string[];
  accountingShort: string;
  tax: string;
  taxLabel: string;
  payment: string[];
  sampleFile: string;
  sampleCompany: string;
  branchExamples: string[];
  vendorExamples: string[];
  currencyNote: string;
};

export const REGIONAL: Record<Region, RegionalContent> = {
  IN: {
    region: "IN",
    accounting: ["Tally", "Zoho Books", "Busy"],
    accountingShort: "Tally / Zoho",
    tax: "GST",
    taxLabel: "GST",
    payment: ["UPI", "Razorpay", "Netbanking"],
    sampleFile: "Sample_Company_Tally_Nov2026.xlsx",
    sampleCompany: "Sharma Traders Pvt. Ltd.",
    branchExamples: ["Pune", "Delhi", "Gurugram"],
    vendorExamples: ["Packaging Supplier X", "Swift Freight", "Om Packers"],
    currencyNote: "Prices in ₹ INR. GST invoice available on request.",
  },
  GLOBAL: {
    region: "GLOBAL",
    accounting: ["QuickBooks", "Xero", "FreshBooks"],
    accountingShort: "QuickBooks / Xero",
    tax: "VAT",
    taxLabel: "VAT / Sales Tax",
    payment: ["Stripe", "Card", "Bank Transfer"],
    sampleFile: "Sample_Company_QuickBooks_Nov2026.xlsx",
    sampleCompany: "Northwind Goods Inc.",
    branchExamples: ["Austin", "Berlin", "London"],
    vendorExamples: ["Packaging Co.", "Swift Logistics", "Omega Supplies"],
    currencyNote: "Prices in selected currency. VAT/Tax invoice available on request.",
  },
};

export function regional(currency: CurrencyCode): RegionalContent {
  return REGIONAL[regionOf(currency)];
}
