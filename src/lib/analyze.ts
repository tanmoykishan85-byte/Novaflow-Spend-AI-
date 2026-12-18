import type { Alert } from "./demo-data";
import { formatCurrency, type CurrencyCode } from "./currency";

export type Row = Record<string, unknown>;
export type Analysis = {
  source: string;
  rowCount: number;
  spend: number;
  wasteful: number;
  losses: number;
  runway: number | null;
  alerts: Alert[];
  tips: { tip: string; saving: number }[];
  categories: { name: string; amount: number }[];
  topVendors: { name: string; amount: number }[];
  duplicateCount: number;
};

const pick = (keys: string[], patterns: RegExp[]) => {
  for (const p of patterns) {
    const k = keys.find((x) => p.test(x.toLowerCase()));
    if (k) return k;
  }
  return undefined;
};

export function toNumber(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v !== "string") return 0;
  const neg = /^\s*(\(|-)/.test(v);
  const n = parseFloat(v.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? (neg ? -n : n) : 0;
}

const monthKey = (d: string) => {
  if (!d) return "";
  const iso = /^(\d{4})-(\d{1,2})/.exec(d);
  if (iso) return `${iso[1]}-${iso[2]}`;
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? d.slice(0, 7) : `${dt.getFullYear()}-${dt.getMonth()}`;
};

const LOSS =
  /(penalt|late fee|late fine|fine\b|interest on|bank charge|bounce|demurrage|surcharge|late payment)/i;

export function analyze(rows: Row[], source: string, currency: CurrencyCode = "INR"): Analysis {
  const F = (n: number) => formatCurrency(n, currency);
  const keys = Object.keys(rows[0] ?? {});
  const amountK = pick(keys, [
    /^amount/,
    /debit/,
    /withdraw/,
    /amount/,
    /value/,
    /total/,
    /paid/,
    /₹|inr|rs/,
  ]);
  const catK = pick(keys, [/categor/, /ledger/, /head/, /group/, /type/, /account/]);
  const vendorK = pick(keys, [/vendor/, /party/, /payee/, /supplier/, /name/, /particular/]);
  const descK = pick(keys, [/desc/, /narration/, /remark/, /memo/, /detail/]);
  const dateK = pick(keys, [/date/, /month/]);
  const invK = pick(keys, [/invoice|bill no|voucher|ref/]);
  const balK = pick(keys, [/balance/]);

  type Tx = {
    amount: number;
    cat: string;
    vendor: string;
    text: string;
    date: string;
    inv: string;
    idx: number;
  };
  const txs: Tx[] = [];
  rows.forEach((r, idx) => {
    const amount = amountK ? Math.abs(toNumber(r[amountK])) : 0;
    if (!amount) return;
    const vendor = String((vendorK && r[vendorK]) ?? "Unknown").trim() || "Unknown";
    const cat = String((catK && r[catK]) ?? "Uncategorised").trim() || "Uncategorised";
    const text = `${vendor} ${cat} ${descK ? String(r[descK] ?? "") : ""}`;
    txs.push({
      amount,
      cat,
      vendor,
      text,
      date: String((dateK && r[dateK]) ?? ""),
      inv: String((invK && r[invK]) ?? ""),
      idx,
    });
  });

  const spend = txs.reduce((s, t) => s + t.amount, 0);
  const sumBy = (f: (t: Tx) => string) => {
    const m = new Map<string, number>();
    txs.forEach((t) => m.set(f(t), (m.get(f(t)) ?? 0) + t.amount));
    return [...m].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
  };
  const categories = sumBy((t) => t.cat).slice(0, 8);
  const topVendors = sumBy((t) => t.vendor).slice(0, 5);

  const alerts: Alert[] = [];
  const tips: Analysis["tips"] = [];

  // Duplicates: same vendor + amount (+ invoice no. when present)
  const seen = new Map<string, Tx>();
  let dupTotal = 0;
  let duplicateCount = 0;
  for (const t of txs) {
    const key = `${t.vendor.toLowerCase()}|${t.amount}|${t.inv.toLowerCase()}`;
    const first = seen.get(key);
    if (first) {
      duplicateCount++;
      dupTotal += t.amount;
      alerts.push({
        type: "duplicate",
        title: `Duplicate Bill Detected: ${F(t.amount)} paid twice to ${t.vendor}`,
        detail: `Rows ${first.idx + 2} and ${t.idx + 2}${t.date ? ` (${first.date} / ${t.date})` : ""}.`,
        amount: t.amount,
      });
    } else seen.set(key, t);
  }
  if (dupTotal)
    tips.push({
      tip: `Recover ${duplicateCount} duplicate payment(s) via debit notes`,
      saving: dupTotal,
    });

  // Vendor price hikes: same vendor + category, latest charge >10% above earliest
  const groups = new Map<string, Tx[]>();
  txs.forEach((t) => {
    const k = `${t.vendor}|${t.cat}`;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  });
  let hikeTotal = 0;
  for (const list of groups.values()) {
    const uniq = list.filter((t, i) => list.findIndex((u) => u.amount === t.amount) === i);
    const first = uniq[0];
    const last = uniq[uniq.length - 1];
    if (!first || !last || uniq.length < 2) continue;
    const pct = (last.amount - first.amount) / first.amount;
    if (pct > 0.1) {
      const extra = last.amount - first.amount;
      hikeTotal += extra;
      alerts.push({
        type: "vendor",
        title: `Vendor Alert: ${last.vendor} increased rate by ${Math.round(pct * 100)}% (${F(extra)} extra)`,
        detail: `${last.cat}: ${F(first.amount)} → ${F(last.amount)}.`,
        amount: extra,
      });
      tips.push({ tip: `Renegotiate or re-quote ${last.vendor} (${last.cat})`, saving: extra });
    }
  }

  // Direct losses
  const lossTx = txs.filter((t) => LOSS.test(t.text));
  const losses = lossTx.reduce((s, t) => s + t.amount, 0);
  lossTx.forEach((t) =>
    alerts.push({
      type: "loss",
      title: `Direct Loss: ${F(t.amount)} — ${t.vendor}`,
      detail: `${t.cat}${t.date ? ` · ${t.date}` : ""}`,
      amount: t.amount,
    }),
  );
  if (losses)
    tips.push({
      tip: "Set due-date reminders to avoid late fees, interest and bank penalties",
      saving: losses,
    });

  const topCat = categories[0];
  if (topCat && spend)
    tips.push({
      tip: `Target a 5% cut in your largest category, ${topCat.name}`,
      saving: Math.round(topCat.amount * 0.05),
    });

  // Runway: last balance ÷ average monthly spend
  let runway: number | null = null;
  if (balK) {
    const bal = [...rows]
      .reverse()
      .map((r) => toNumber(r[balK]))
      .find((n) => n > 0);
    const months = new Set(txs.map((t) => monthKey(t.date)).filter(Boolean)).size || 1;
    if (bal && spend) runway = Math.round((bal / (spend / months)) * 10) / 10;
  }

  alerts.sort((a, b) => b.amount - a.amount);
  tips.sort((a, b) => b.saving - a.saving);
  return {
    source,
    rowCount: txs.length,
    spend,
    wasteful: dupTotal + hikeTotal,
    losses,
    runway,
    alerts,
    tips,
    categories,
    topVendors,
    duplicateCount,
  };
}

export function answerFor(q: string, a: Analysis, currency: CurrencyCode = "INR"): string {
  const L = (n: number) => formatCurrency(n, currency);
  const s = q.toLowerCase();
  const top = a.alerts[0];
  if (/(lose|lost|loss|most money|leak)/.test(s))
    return top
      ? `Your biggest leak in ${a.source} is: ${top.title} (${L(top.amount)}). In total I found ${L(a.wasteful)} in wasteful spend and ${L(a.losses)} in direct losses across ${a.alerts.length} issues.`
      : `I didn't find duplicates, price hikes or penalties in ${a.source}. Your largest category is ${a.categories[0]?.name ?? "—"}.`;
  if (/(vendor|supplier|hike|price)/.test(s)) {
    const h = a.alerts.filter((x) => x.type === "vendor");
    const tv = a.topVendors
      .slice(0, 3)
      .map((v) => `${v.name} (${L(v.amount)})`)
      .join(", ");
    return `${h.length ? h.map((x) => x.title.replace("Vendor Alert: ", "")).join("; ") + ". " : "No vendor price hikes over 10% found. "}Top vendors by spend: ${tv || "—"}.`;
  }
  if (/(duplicate|twice)/.test(s))
    return a.duplicateCount
      ? `${a.duplicateCount} duplicate payment(s) found, worth ${L(a.alerts.filter((x) => x.type === "duplicate").reduce((t, x) => t + x.amount, 0))}. ${a.alerts.find((x) => x.type === "duplicate")?.detail ?? ""}`
      : "No duplicate payments found in this file.";
  if (/(gst|tax|penalt|fee|interest)/.test(s))
    return a.losses
      ? `You paid ${L(a.losses)} in penalties, late fees, interest or bank charges.`
      : "No penalties or late fees detected in this file.";
  if (/(categor|where.*spend|biggest|highest)/.test(s))
    return `Top categories: ${a.categories
      .slice(0, 4)
      .map((c) => `${c.name} ${L(c.amount)} (${Math.round((c.amount / (a.spend || 1)) * 100)}%)`)
      .join(", ")}.`;
  if (/(runway|burn|cash)/.test(s))
    return a.runway !== null
      ? `Based on your closing balance, you have about ${a.runway} months of cash runway.`
      : "Your file has no balance column, so I can't calculate runway. Add a 'Balance' column to see it.";
  if (/(save|saving|cut|reduce)/.test(s))
    return a.tips.length
      ? `Following my ${a.tips.length} tips could save about ${L(a.tips.reduce((t, x) => t + x.saving, 0))}. Start with: ${a.tips[0]?.tip}.`
      : "No clear savings found yet.";
  return `${a.source}: ${a.rowCount.toLocaleString("en-IN")} transactions, total spend ${L(a.spend)}, wasteful spend ${L(a.wasteful)}, direct losses ${L(a.losses)}. Ask about vendors, duplicates, categories, penalties, savings or runway.`;
}
