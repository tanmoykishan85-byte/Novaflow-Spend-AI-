import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Wallet,
  Droplets,
  AlertOctagon,
  Hourglass,
  Upload,
  Database,
  TrendingUp,
  Copy,
  Receipt,
  Lightbulb,
  Send,
  Download,
  Settings,
  X,
  Bot,
  ArrowLeft,
  FileCheck2,
  Loader2,
  LayoutDashboard,
  ShieldCheck,
  Lock,
  ExternalLink,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { AdminLeads } from "@/components/AdminLeads";
import { TrialBanner } from "@/components/TrialBanner";
import { PaymentModal } from "@/components/PaymentModal";
import { CurrencySwitcher, useCurrency } from "@/components/CurrencySwitcher";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { getTrialStatus, type TrialStatus } from "@/lib/billing";
import { getSampleAnalysis, money, type Alert } from "@/lib/demo-data";
import { analyze, type Analysis, type Row } from "@/lib/analyze";
import { regional } from "@/lib/currency";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Live Enterprise Demo — Novaflow Spend AI" },
      {
        name: "description",
        content:
          "Try Novaflow Spend AI with global sample business data: spend breakdown, leak alerts, savings recommendations and AI assistant — in any currency.",
      },
      { property: "og:title", content: "Novaflow Spend AI Live Enterprise Demo" },
      {
        property: "og:description",
        content: "See how AI finds hidden cash leaks and optimizes global enterprise spend.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Demo,
});

const alertIcon: Record<Alert["type"], typeof TrendingUp> = {
  vendor: TrendingUp,
  duplicate: Copy,
  loss: Receipt,
  waste: Droplets,
};

type Msg = {
  role: "user" | "ai";
  text: string;
  sources?: Array<{ url: string; title?: string }>;
  isError?: boolean;
};

function Demo() {
  const { currency } = useCurrency();
  const reg = regional(currency);
  const [tab, setTab] = useState<"dashboard" | "admin">("dashboard");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("tab") === "admin" || p.get("admin") === "1210" || p.get("admin") === "true") {
      setTab("admin");
    }
  }, []);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [data, setData] = useState<Analysis>(() => getSampleAnalysis("INR"));
  const [error, setError] = useState<string | null>(null);
  const { alerts, tips, categories } = data;
  const [settings, setSettings] = useState(false);
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [brand, setBrand] = useState("Sharma & Co. Chartered Accountants");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "ai",
      text: `Hi! I've audited your ${reg.accountingShort} books. Ask me anything, like “Where did we lose the most money?”`,
    },
  ]);
  const [q, setQ] = useState("");
  const [thinking, setThinking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [trial, setTrial] = useState<TrialStatus | null>(null);
  const [paying, setPaying] = useState(false);
  const locked = trial?.expired ?? false;

  // Re-load sample data and reset assistant greeting when currency changes.
  useEffect(() => {
    setData(getSampleAnalysis(currency));
    setMsgs([
      {
        role: "ai",
        text: `Hi! I've audited your ${reg.accountingShort} books. Ask me anything, like “Where did we lose the most money?”`,
      },
    ]);
  }, [currency, reg.accountingShort]);

  useEffect(() => {
    setTrial(getTrialStatus(Date.now(), currency));
    const id = setInterval(() => setTrial(getTrialStatus(Date.now(), currency)), 60_000);
    return () => clearInterval(id);
  }, [currency]);

  const loadSample = () => {
    if (locked) return;
    setBusy(true);
    setError(null);
    const sample = getSampleAnalysis(currency);
    setFileName(sample.source);
    setTimeout(() => {
      setData(sample);
      setLoaded(true);
      setBusy(false);
    }, 1000);
  };

  const onFile = async (f: File | undefined) => {
    if (!f || locked) return;
    if (!/\.(csv|xlsx|xls)$/i.test(f.name)) {
      setError("Please upload a CSV or Excel (.xlsx/.xls) file.");
      return;
    }
    setBusy(true);
    setError(null);
    setFileName(f.name);
    try {
      const XLSX = await import("xlsx");
      const wb = /\.csv$/i.test(f.name)
        ? XLSX.read(await f.text(), { type: "string" })
        : XLSX.read(await f.arrayBuffer(), { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0] ?? ""];
      const rows = sheet
        ? XLSX.utils.sheet_to_json<Row>(sheet, { raw: false, defval: "", dateNF: "yyyy-mm-dd" })
        : [];
      const result = analyze(rows, f.name, currency);
      if (!result.rowCount) throw new Error("no amounts");
      setData(result);
      setLoaded(true);
      setMsgs((m) => [
        ...m,
        {
          role: "ai",
          text: `I've audited ${f.name}: ${result.rowCount.toLocaleString()} transactions, ${money(result.spend, currency)} total spend, ${result.alerts.length} issues found. Ask me anything about it.`,
        },
      ]);
    } catch {
      setError(
        "Couldn't find an amount column in that file. Make sure it has headers like Date, Vendor, Category, Amount.",
      );
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const ask = async (text: string) => {
    const t = text.trim();
    if (!t || thinking) return;
    const prevMsgs = msgs;
    setMsgs((m) => [...m, { role: "user", text: t }]);
    setQ("");
    setThinking(true);
    try {
      const contextData = {
        source: data.source,
        rowCount: data.rowCount,
        totalSpend: data.spend,
        wastefulSpend: data.wasteful,
        directLosses: data.losses,
        cashRunwayMonths: data.runway,
        topCategories: data.categories.slice(0, 10),
        alerts: data.alerts.slice(0, 12),
        savingsTips: data.tips.slice(0, 8),
      };
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: t,
          currency,
          contextData,
          history: prevMsgs
            .filter((m) => !m.isError)
            .slice(-10)
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        reply?: string;
        sources?: Array<{ url: string; title?: string }>;
        error?: string;
      };
      if (!res.ok || !json.reply) {
        throw new Error(json.error || "AI assistant could not reply right now. Please try again.");
      }
      setMsgs((m) => [...m, { role: "ai", text: json.reply ?? "", sources: json.sources }]);
    } catch (err) {
      setMsgs((m) => [
        ...m,
        {
          role: "ai",
          text:
            err instanceof Error
              ? err.message
              : "AI assistant could not reply right now. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const downloadPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const title = whiteLabel ? brand : "Novaflow Spend AI";
    const moneyFmt = (n: number) => money(n, currency);
    let y = 20;
    doc.setFontSize(18);
    doc.text(title, 14, y);
    y += 8;
    doc.setFontSize(12);
    doc.text("Executive Spend & Leakage Audit Report", 14, y);
    y += 12;
    doc.setFontSize(11);
    [
      ["Source", data.source],
      ["Total Spend", moneyFmt(data.spend)],
      ["Wasteful Spend Detected", moneyFmt(data.wasteful)],
      ["Direct Losses & Penalties", moneyFmt(data.losses)],
      ["Cash Runway", data.runway !== null ? `${data.runway} months` : "N/A"],
    ].forEach(([k, v]) => {
      doc.text(`${k}: ${v}`, 14, y);
      y += 7;
    });
    y += 5;
    doc.setFontSize(13);
    doc.text("Key Alerts", 14, y);
    y += 8;
    doc.setFontSize(10);
    alerts.slice(0, 15).forEach((a) => {
      doc.text(doc.splitTextToSize(`• ${a.title} (${moneyFmt(a.amount)})`, 180), 14, y);
      y += 7;
    });
    y += 5;
    doc.setFontSize(13);
    doc.text("Savings Recommendations", 14, y);
    y += 8;
    doc.setFontSize(10);
    tips.forEach((t) => {
      doc.text(doc.splitTextToSize(`• ${t.tip} — save ${moneyFmt(t.saving)}/month`, 180), 14, y);
      y += 7;
    });
    doc.save(`${title.replace(/\W+/g, "-")}-Audit-Report.pdf`);
  };

  const totalSaving = tips.reduce((s, t) => s + t.saving, 0);
  const maxCat = categories[0]?.amount ?? 1;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              aria-label="Back to home"
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            {whiteLabel ? (
              <span className="flex min-w-0 items-center gap-2 font-bold">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="h-8 w-8 shrink-0 rounded object-cover" />
                ) : (
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-secondary text-sm">
                    {brand.charAt(0)}
                  </span>
                )}
                <span className="truncate">{brand}</span>
              </span>
            ) : (
              <Logo />
            )}
            {trial && (
              <span
                className={`hidden rounded-full px-2 py-0.5 text-xs sm:inline ${locked ? "bg-destructive/15 text-destructive" : "bg-accent text-accent-foreground"}`}
              >
                {locked ? "Trial expired" : `Trial · ${trial.daysLeft} days left`}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <CurrencySwitcher />
            <PWAInstallButton />
            <button
              onClick={downloadPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-glow"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download Executive PDF Report</span>
            </button>
            <button
              onClick={() => setSettings(true)}
              aria-label="Settings"
              className="rounded-xl border border-border p-2 transition hover:bg-secondary"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav aria-label="Dashboard sections" className="mx-auto flex max-w-7xl gap-1 px-4">
          <button
            onClick={() => setTab("dashboard")}
            aria-current={tab === "dashboard" ? "page" : undefined}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition ${tab === "dashboard" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </button>
          {tab === "admin" && (
            <button
              onClick={() => setTab("admin")}
              aria-current="page"
              className="inline-flex items-center gap-2 border-b-2 border-primary px-3 py-2 text-sm font-medium text-foreground transition"
            >
              <ShieldCheck className="h-4 w-4 text-primary" />
              Admin Hub
            </button>
          )}
        </nav>
      </header>

      {tab === "admin" ? (
        <AdminLeads />
      ) : (
        <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            {trial && <TrialBanner trial={trial} onUpgrade={() => setPaying(true)} />}
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                [Wallet, "Total Spend", money(data.spend, currency), "text-foreground"],
                [
                  Droplets,
                  "Wasteful Spend Detected",
                  money(data.wasteful, currency),
                  "text-warning",
                ],
                [
                  AlertOctagon,
                  "Direct Losses & Penalties",
                  money(data.losses, currency),
                  "text-destructive",
                ],
                [
                  Hourglass,
                  "Cash Runway",
                  data.runway !== null ? `${data.runway} Months` : "N/A",
                  "text-primary",
                ],
              ].map(([Icon, label, val, cls]) => {
                const I = Icon as typeof Wallet;
                return (
                  <div
                    key={label as string}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <I className="h-4 w-4 shrink-0" />
                      {label as string}
                    </div>
                    <div className={`mt-2 text-xl font-bold md:text-2xl ${cls as string}`}>
                      {val as string}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              className="relative overflow-hidden rounded-xl border-2 border-dashed border-primary/40 bg-card p-6 text-center"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void onFile(e.dataTransfer.files[0]);
              }}
            >
              {locked && (
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-card/90 p-6 backdrop-blur-sm"
                  role="alert"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-destructive/15">
                    <Lock className="h-5 w-5 text-destructive" />
                  </span>
                  <p className="font-semibold text-balance">
                    Trial Expired — Upgrade Plan to Continue
                  </p>
                  <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">
                    Your 15-day free trial has ended. Activate your plan to keep uploading files and
                    running AI audits.
                  </p>
                  <button
                    onClick={() => setPaying(true)}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow"
                  >
                    Upgrade / Activate Plan Now
                  </button>
                </div>
              )}
              {busy ? (
                <div className="flex flex-col items-center gap-2 py-4">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p>AI is auditing {fileName}…</p>
                </div>
              ) : loaded ? (
                <div className="flex flex-col items-center gap-2 py-2">
                  <FileCheck2 className="h-8 w-8 text-primary" />
                  <p className="font-semibold">
                    {fileName} audited — {data.rowCount.toLocaleString()} transactions checked
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {alerts.length} issues found · {data.duplicateCount} duplicates ·{" "}
                    {money(totalSaving, currency)} potential monthly savings
                  </p>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="mt-2 text-sm text-primary underline"
                  >
                    Upload another file
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-8 w-8 text-primary" />
                  <p className="mt-2 font-semibold">
                    Drop your {reg.accountingShort} export, Excel or CSV here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Needs columns like Date, Vendor, Category, Amount (Balance optional) ·
                    Read-only, stays in your browser
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="rounded-xl border border-border px-4 py-2 text-sm font-medium transition hover:bg-secondary"
                    >
                      Choose File
                    </button>
                    <button
                      onClick={loadSample}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-glow"
                    >
                      <Database className="h-4 w-4" />
                      Load Sample {reg.accountingShort} Data
                    </button>
                  </div>
                </>
              )}
              {error && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {error}
                </p>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                className="hidden"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold">AI Leakage & Alerts Feed</h2>
                <ul className="mt-4 space-y-3">
                  {alerts.length === 0 && (
                    <li className="text-sm text-muted-foreground">
                      No leaks detected in this file.
                    </li>
                  )}
                  {alerts.slice(0, 12).map((a, i) => {
                    const I = alertIcon[a.type];
                    const tone =
                      a.type === "loss"
                        ? "text-destructive"
                        : a.type === "vendor"
                          ? "text-warning"
                          : "text-primary";
                    return (
                      <li
                        key={i}
                        className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 rounded-lg bg-secondary/60 p-3"
                      >
                        <I className={`mt-0.5 h-5 w-5 ${tone}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{a.title}</p>
                          <p className="text-xs text-muted-foreground">{a.detail}</p>
                        </div>
                        <span className={`text-sm font-bold ${tone}`}>
                          {money(a.amount, currency)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <div className="space-y-6">
                <section className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold">AI Savings Tips</h2>
                    <span className="text-sm font-bold text-primary">
                      {money(totalSaving, currency)}/mo
                    </span>
                  </div>
                  <ul className="mt-4 space-y-3">
                    {tips.map((t) => (
                      <li
                        key={t.tip}
                        className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 text-sm"
                      >
                        <Lightbulb className="mt-0.5 h-4 w-4 text-primary" />
                        <span>{t.tip}</span>
                        <span className="font-semibold text-primary">
                          {money(t.saving, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="rounded-xl border border-border bg-card p-5">
                  <h2 className="font-semibold">Spend by Category</h2>
                  <ul className="mt-4 space-y-3">
                    {categories.map((c) => (
                      <li key={c.name} className="text-sm">
                        <div className="flex justify-between gap-2">
                          <span className="min-w-0 truncate">{c.name}</span>
                          <span className="text-muted-foreground">{money(c.amount, currency)}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-secondary">
                          <div
                            className="h-2 rounded-full bg-primary"
                            style={{ width: `${(c.amount / maxCat) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          </div>

          <aside className="flex h-[600px] flex-col rounded-xl border border-border bg-card lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
            <div className="flex items-center justify-between gap-2 border-b border-border p-4">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                <div>
                  <h2 className="font-semibold leading-tight">Ask AI Assistant</h2>
                  <p className="text-[11px] text-muted-foreground">Gemini · Live Web Search</p>
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[88%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "ml-auto whitespace-pre-wrap bg-primary text-primary-foreground"
                      : m.isError
                        ? "border border-destructive/40 bg-destructive/10 text-destructive"
                        : "bg-secondary"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>
                  {m.role === "ai" && m.sources && m.sources.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1 border-t border-border/60 pt-1.5">
                      {m.sources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-[200px] items-center gap-1 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-primary hover:bg-primary/10"
                        >
                          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{s.title || s.url}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {thinking && (
                <div className="inline-flex w-fit items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  Searching &amp; thinking…
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 px-4 pb-2">
              {[
                "Where did we lose the most money?",
                "How can we save more?",
                `Latest ${reg.tax} rules & tips`,
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => void ask(s)}
                  disabled={thinking}
                  className="rounded-full border border-border px-3 py-1 text-xs hover:border-primary disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2 border-t border-border p-3"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(q);
              }}
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Ask anything — ledger, ${reg.tax}, math, news…`}
                aria-label="Ask a question"
                className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
              <button
                type="submit"
                aria-label="Send"
                className="rounded-lg bg-primary p-2 text-primary-foreground"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </aside>
        </main>
      )}

      {paying && trial && <PaymentModal trial={trial} onClose={() => setPaying(false)} />}

      {settings && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-background/70 p-4 backdrop-blur-sm"
          onClick={() => setSettings(false)}
        >
          <div
            role="dialog"
            aria-label="Settings"
            className="w-full max-w-md rounded-xl border border-border bg-card p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Settings</h2>
              <button aria-label="Close" onClick={() => setSettings(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mt-6 flex items-center justify-between gap-4">
              <span>
                <span className="block font-medium">White-Label Branding</span>
                <span className="text-sm text-muted-foreground">
                  Show your logo on the dashboard and PDF reports
                </span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={whiteLabel}
                onClick={() => setWhiteLabel((v) => !v)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${whiteLabel ? "bg-primary" : "bg-secondary"}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition ${whiteLabel ? "left-5" : "left-0.5"}`}
                />
              </button>
            </label>
            {whiteLabel && (
              <div className="mt-4 space-y-3">
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  aria-label="Company name"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                />
                <label className="block text-sm">
                  Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1 block w-full text-sm text-muted-foreground"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setLogoUrl(URL.createObjectURL(f));
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
