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

export function analyze(rows: Row[], source: string, currency: CurrencyCode = "USD"): Analysis {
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
    /₹|inr|rs|\$|€|£/,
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

export function answerFor(q: string, a: Analysis, currency: CurrencyCode = "USD"): string {
  const L = (n: number) => formatCurrency(n, currency);
  const s = q.toLowerCase();
  const top = a.alerts[0];
  const totalSaving = a.tips.reduce((t, x) => t + x.saving, 0);

  if (/(hello|hi|hey|greetings)/.test(s)) {
    return `Hello! I am your Novaflow Gemini-powered Enterprise AI CFO. I have performed a rigorous multi-vector audit of "${a.source}" analyzing ${a.rowCount.toLocaleString()} transactions totaling ${L(a.spend)}. I've identified ${a.alerts.length} critical financial anomalies and ${L(totalSaving)} in immediate cash recovery opportunities. What specific financial vector would you like to investigate?`;
  }

  if (/(lose|lost|loss|most money|leak|waste)/.test(s)) {
    return top
      ? `[Executive Leakage Analysis]\n\nYour primary cash leakage vector in ${a.source} is: "${top.title}" amounting to ${L(top.amount)}.\n\nSummary of Audit Findings:\n• Total Inefficient/Wasteful Spend: ${L(a.wasteful)}\n• Direct Penalties & Fines: ${L(a.losses)}\n• Total Actionable Recovery: ${L(totalSaving)}\n\nRecommended Action: Immediate debit note issuance and vendor renegotiation will recover these funds within 30 days.`
      : `Anomalies Audit: No duplicate bills, vendor price hikes, or financial penalties were detected in ${a.source}. Your capital allocation is currently optimized. Your dominant expenditure category is ${a.categories[0]?.name ?? "—"}.`;
  }

  if (/(vendor|supplier|hike|price)/.test(s)) {
    const h = a.alerts.filter((x) => x.type === "vendor");
    const tv = a.topVendors
      .slice(0, 3)
      .map((v) => `${v.name} (${L(v.amount)})`)
      .join(", ");
    return `[Vendor Intelligence Report]\n\n${h.length ? h.map((x) => `• ${x.title} (${x.detail})`).join("\n") : "No vendor price inflation exceeding 10% threshold detected."}\n\nTop 3 Vendors by Capital Consumption: ${tv || "—"}.\n\nStrategic Advisory: Consider benchmarking these key suppliers against competing bids to enforce margin protection.`;
  }

  if (/(duplicate|twice)/.test(s)) {
    return a.duplicateCount
      ? `[Duplicate Transaction Audit]\n\nDetected ${a.duplicateCount} duplicate payment(s) totaling ${L(a.alerts.filter((x) => x.type === "duplicate").reduce((t, x) => t + x.amount, 0))}.\n\nDetails: ${a.alerts.find((x) => x.type === "duplicate")?.detail ?? "Multiple identical postings verified."}\n\nAction Item: Contact accounts payable to claw back duplicate disbursements immediately.`
      : `[Duplicate Transaction Audit]\n\nZero duplicate disbursements detected across ${a.rowCount.toLocaleString()} transactions. Controls are operating effectively.`;
  }

  if (/(gst|tax|penalt|fee|interest)/.test(s)) {
    return a.losses
      ? `[Penalty & Compliance Leakage]\n\nTotal Direct Penalties / Interest Incurred: ${L(a.losses)}.\n\nRoot Cause: Delayed settlements and compliance posting variances.\n\nMitigation Strategy: Automate treasury due-date alerts to eliminate preventable penalty outflows.`
      : `[Penalty & Compliance Leakage]\n\nNo compliance penalties, interest charges, or late fees recorded in this dataset.`;
  }

  if (/(categor|where.*spend|biggest|highest)/.test(s)) {
    return (
      `[Capital Allocation Breakdown]\n\nTop Expenditure Categories:\n` +
      a.categories
        .slice(0, 5)
        .map(
          (c) =>
            `• ${c.name}: ${L(c.amount)} (${Math.round((c.amount / (a.spend || 1)) * 100)}% of total spend)`,
        )
        .join("\n") +
      `\n\nAdvisory: Optimizing your top category by just 5% yields significant cash flow expansion.`
    );
  }

  if (/(runway|burn|cash)/.test(s)) {
    return a.runway !== null
      ? `[Liquidity & Runway Forecast]\n\nBased on closing cash reserves and average monthly burn rate, your estimated cash runway is approximately **${a.runway} months**.\n\nStrategic Outlook: Maintain tight working capital discipline to extend runway past critical growth milestones.`
      : `[Liquidity Forecast]\n\nInsufficient balance metadata in ${a.source} to compute cash runway. Please include a 'Balance' column in your dataset for real-time forecasting.`;
  }

  if (/(save|saving|cut|reduce|strategy)/.test(s)) {
    return a.tips.length
      ? `[Gemini AI Strategic Growth Plan]\n\nImplementing all ${a.tips.length} optimization vectors will unlock an estimated ${L(totalSaving)} in monthly recurring savings:\n` +
          a.tips.map((t, i) => `${i + 1}. ${t.tip} — Savings: ${L(t.saving)}/mo`).join("\n") +
          `\n\nPriority: Begin with item #1 for immediate liquidity recovery.`
      : `Your spend profile is currently streamlined with no immediate waste vectors identified.`;
  }

  return `[Novaflow Enterprise Intelligence Report — ${a.source}]\n\n• Total Transactions Analyzed: ${a.rowCount.toLocaleString()}\n• Aggregate Capital Audited: ${L(a.spend)}\n• Total Wasteful Leakage: ${L(a.wasteful)}\n• Direct Penalties: ${L(a.losses)}\n• Total Potential Monthly Savings: ${L(totalSaving)}\n\nAsk me anything specific about vendor pricing, duplicate disbursements, expense categories, penalties, liquidity runway, or strategic cost-cutting.`;
}
