import { createFileRoute } from "@tanstack/react-router";
import {
  PieChart,
  Droplets,
  AlertOctagon,
  TrendingUp,
  Lightbulb,
  MessageSquare,
  Hourglass,
  FileText,
  Building2,
  Send,
  Users,
  Palette,
  Upload,
  Cpu,
  PiggyBank,
  Check,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Globe2,
} from "lucide-react";
import { motion } from "framer-motion";
import { Logo } from "@/components/Logo";
import { TrialModal } from "@/components/TrialModal";
import { CurrencySwitcher, useCurrency } from "@/components/CurrencySwitcher";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { AnimatedCounter, Reveal, Stagger, staggerItem } from "@/components/AnimatedCounter";
import { PLAN_NAMES, type Plan } from "@/lib/leads";
import { CURRENCIES, formatCurrency, regional, type CurrencyCode } from "@/lib/currency";
import { kpis } from "@/lib/demo-data";
import { useMemo, useState } from "react";
import { LeakCalculator } from "@/components/LeakCalculator";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Novaflow Spend AI — Global Enterprise Spend & Profit Intelligence" },
      {
        name: "description",
        content:
          "Novaflow Spend AI is an AI-powered financial audit platform for global enterprises — detect duplicate bills, vendor price hikes, and hidden cash leaks in any currency.",
      },
      {
        property: "og:title",
        content: "Novaflow Spend AI — Global Enterprise Spend & Profit Intelligence",
      },
      {
        property: "og:description",
        content:
          "AI-powered spend intelligence for businesses in $ USD, € EUR, £ GBP, ₹ INR. Find hidden cash leaks and boost profit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  [
    PieChart,
    "Smart Spend & Category Breakdown",
    "Every unit of currency auto-tagged into categories, vendors and cost centres.",
  ],
  [
    Droplets,
    "Wasteful Spend & Leakage Detector",
    "Flags unused subscriptions, duplicate bills and idle spend.",
  ],
  [
    AlertOctagon,
    "Direct Loss & Penalty Tracker",
    "Tracks GST / VAT late fees, interest, bank charges and penalties.",
  ],
  [TrendingUp, "Vendor Price Hike Alerts", "Know instantly when a supplier quietly raises rates."],
  [
    Lightbulb,
    "AI Cost-Cutting & Savings Recommendations",
    "Clear, ranked actions with estimated currency savings.",
  ],
  [
    MessageSquare,
    "Conversational AI Finance Assistant",
    "Ask questions in plain English, get answers in seconds.",
  ],
  [Hourglass, "Cash Runway & Burn Rate Predictor", "See how many months of cash you have left."],
  [FileText, "One-Click Executive Audit Reports", "Board-ready PDF reports for owners and CAs."],
  [
    Building2,
    "Multi-Branch & Department Tracking",
    "Compare spend across branches, teams and projects.",
  ],
  [
    Send,
    "Automated WhatsApp & Email Daily Digest",
    "A short daily summary of leaks, delivered where you are.",
  ],
  [
    Users,
    "Role-Based Team Access & Approval Limits",
    "Control who sees what and who can approve how much.",
  ],
  [
    Palette,
    "White-Label Reporting & Custom Branding",
    "Your logo, your colours — perfect for accounting firms.",
  ],
] as const;

type PlanDef = { name: Plan; popular: boolean; items: string[] };

const planItems: Record<Plan, string[]> = {
  Starter: [
    "1 User Login",
    "Up to 500 Bills / Excel rows",
    "Core Spend, Loss & Savings AI Reports",
  ],
  Growth: [
    "Up to 5 Team Members",
    "3,000 Bills / rows",
    "Vendor Price Hike Alerts",
    "Daily WhatsApp Digest",
    "Everything in Starter",
  ],
  "Business Pro": [
    "Unlimited Team Logins",
    "10,000+ Bills",
    "Multi-Branch Tracking",
    "White-Label Reporting",
    "Priority Support",
  ],
};

function CTA({
  children,
  onClick,
  variant = "primary",
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant?: "primary" | "ghost";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-center font-semibold transition-all duration-300";
  const styles =
    variant === "primary"
      ? "bg-primary text-primary-foreground shadow-[0_10px_40px_-10px_var(--primary)] hover:bg-primary-glow hover:shadow-[0_14px_50px_-8px_var(--primary)] hover:-translate-y-0.5"
      : "border border-border bg-card/60 backdrop-blur hover:border-primary/50 hover:bg-secondary";
  return (
    <button onClick={onClick} className={`${base} ${styles}`}>
      {children} <ArrowRight className="h-4 w-4 shrink-0" />
    </button>
  );
}

function Landing() {
  const { currency } = useCurrency();
  const [plan, setPlan] = useState<Plan | null>(null);
  const cur = CURRENCIES[currency];
  const reg = regional(currency);

  const stats = useMemo(() => {
    const c = (n: number) => (currency === "INR" ? n : Math.round(n * cur.rate));
    return {
      spend: c(kpis.spend),
      leaks: c(kpis.wasteful + kpis.losses),
      savings: c(106900),
      runway: kpis.runway,
    };
  }, [currency, cur.rate]);

  const plans: PlanDef[] = [
    { name: "Starter", popular: false, items: planItems.Starter },
    { name: "Growth", popular: true, items: planItems.Growth },
    { name: "Business Pro", popular: false, items: planItems["Business Pro"] },
  ];

  const priceFor = (p: Plan) => {
    const prices = cur.prices;
    return p === "Starter" ? prices.starter : p === "Growth" ? prices.growth : prices.business;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {plan && <TrialModal plan={plan} onClose={() => setPlan(null)} />}

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition hover:text-foreground">
              Features
            </a>
            <a href="#how" className="transition hover:text-foreground">
              How it works
            </a>
            <a href="#pricing" className="transition hover:text-foreground">
              Pricing
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <CurrencySwitcher />
            <PWAInstallButton />
            <button
              onClick={() => setPlan("Growth")}
              className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              Launch Free Trial
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-aurora">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center md:py-28">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-accent/60 px-4 py-1.5 text-xs font-medium text-accent-foreground backdrop-blur">
              <Globe2 className="h-3.5 w-3.5" />
              Global AI Profit &amp; Spend Intelligence · {cur.flag} {cur.code}
            </span>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Stop Hidden Cash Leaks.{" "}
              <span className="text-gradient">Turn Every Unit of Spend Into Pure Profit.</span>
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Upload your {reg.accountingShort} sheets, invoices, or statements — our AI
              automatically tracks where every {cur.symbol} goes, catches vendor overcharges and
              direct losses, and gives you actionable steps to cut costs.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <CTA onClick={() => setPlan("Growth")}>
                Start Your 15-Day Free Trial (Cancel Anytime)
              </CTA>
              <a
                href="#how"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card/60 px-6 py-3 text-center font-semibold backdrop-blur transition hover:border-primary/50"
              >
                See How It Works
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.32}>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 text-primary" /> 100% Read-Only &amp; Encrypted
              <span className="hidden sm:inline">•</span>
              Works with {reg.accounting.join(", ")}, Excel &amp; PDF
              <span className="hidden sm:inline">•</span>
              Built for Multi-Branch Teams &amp; CAs
            </p>
          </Reveal>

          {/* Hero stats with animated counters */}
          <Reveal delay={0.4}>
            <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4">
              {[
                {
                  label: "Spend Audited / mo",
                  value: stats.spend,
                  currency: cur.code,
                  icon: PieChart,
                },
                { label: "Leaks Detected", value: stats.leaks, currency: cur.code, icon: Droplets },
                {
                  label: "Potential Savings / mo",
                  value: stats.savings,
                  currency: cur.code,
                  icon: PiggyBank,
                },
                { label: "Cash Runway", value: stats.runway, suffix: " mo", icon: Hourglass },
              ].map((s) => {
                const I = s.icon;
                return (
                  <div key={s.label} className="glass rounded-2xl p-5 text-left">
                    <I className="h-5 w-5 text-primary" />
                    <div className="mt-3 text-2xl font-extrabold tracking-tight md:text-3xl">
                      {s.suffix ? (
                        <AnimatedCounter
                          value={s.value}
                          format={(n) => `${n.toFixed(1)}${s.suffix}`}
                        />
                      ) : (
                        <AnimatedCounter value={s.value} currency={s.currency} />
                      )}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{s.label}</div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-24">
        <Reveal>
          <h2 className="text-center text-3xl font-bold md:text-4xl">
            Everything you need to plug the leaks
          </h2>
          <p className="mt-3 text-center text-muted-foreground">
            12 AI-powered tools, one simple dashboard.
          </p>
        </Reveal>

        <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" stagger={0.05}>
          {features.map(([Icon, title, desc]) => (
            <motion.div
              key={title}
              variants={staggerItem}
              className="hover-glow group rounded-2xl border border-border bg-card/60 p-6 backdrop-blur-sm"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent/60 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </motion.div>
          ))}
        </Stagger>
      </section>

      {/* Interactive Savings Estimator */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <Reveal>
          <LeakCalculator currency={currency} onStartTrial={() => setPlan("Growth")} />
        </Reveal>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-24">
          <Reveal>
            <h2 className="text-center text-3xl font-bold md:text-4xl">How it works</h2>
            <p className="mt-3 text-center text-muted-foreground">
              From raw books to actionable savings in three steps.
            </p>
          </Reveal>
          <Stagger className="mt-12 grid gap-6 md:grid-cols-3" stagger={0.1}>
            {[
              [
                Upload,
                "Upload Your Data",
                `Drop in ${reg.accountingShort} exports, Excel sheets, invoices or bank statements.`,
              ],
              [
                Cpu,
                "AI Audits Every Transaction",
                "Our AI checks every line for overcharges, duplicates and penalties.",
              ],
              [
                PiggyBank,
                "Act & Save Cash",
                `Follow ranked, ${cur.symbol}-backed actions and watch profit grow.`,
              ],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Upload;
              return (
                <motion.div
                  key={t as string}
                  variants={staggerItem}
                  className="glass rounded-2xl p-7"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-primary font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <I className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{t as string}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{d as string}</p>
                </motion.div>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-24">
        <Reveal>
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="text-center text-3xl font-bold md:text-4xl">
              Simple, transparent pricing
            </h2>
          </div>
          <p className="mt-3 text-center text-muted-foreground">
            Every plan starts with a 15-day free trial ({formatCurrency(0, currency)} due today).
            Cancel anytime. Prices in {cur.flag} {cur.code}.
          </p>
        </Reveal>

        <Stagger className="mt-12 grid gap-6 md:grid-cols-3" stagger={0.08}>
          {plans.map((p) => {
            const price = priceFor(p.name);
            return (
              <motion.div
                key={p.name}
                variants={staggerItem}
                className={`hover-glow relative flex flex-col rounded-3xl border bg-card/70 p-8 backdrop-blur ${
                  p.popular
                    ? "border-primary shadow-[0_20px_60px_-20px_var(--primary)]"
                    : "border-border"
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-lg">
                    Most Popular
                  </span>
                )}
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <p className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold">{formatCurrency(price, currency)}</span>
                  <span className="text-muted-foreground">/month</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{reg.currencyNote}</p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      {it}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => setPlan(p.name)}
                  className={`mt-8 rounded-xl px-4 py-3 text-center font-semibold transition-all ${
                    p.popular
                      ? "bg-primary text-primary-foreground hover:bg-primary-glow hover:-translate-y-0.5"
                      : "border border-border hover:bg-secondary hover:border-primary/50"
                  }`}
                >
                  Start 15-Day Free Trial
                </button>
              </motion.div>
            );
          })}
        </Stagger>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-24">
        <Reveal>
          <div className="glass-strong relative overflow-hidden rounded-3xl p-10 text-center md:p-14">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-primary-glow/20 blur-3xl" />
            <div className="relative">
              <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
              <h2 className="mt-4 text-2xl font-bold md:text-3xl">Ready to review your spend?</h2>
              <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                Upload a {cur.flag} {cur.code} spreadsheet or ledger export in Novaflow Spend AI to
                audit spend, flag leaks, and review savings actions — in minutes.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <CTA onClick={() => setPlan("Growth")}>Launch 15-Day Free Trial / Live Demo</CTA>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                {formatCurrency(0, currency)} due today · Read-only access · Cancel anytime
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-border/60 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">
          Novaflow Spend AI · Global Enterprise Financial Intelligence
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          <a
            href="/demo?admin=1210"
            className="hover:text-muted-foreground/80 transition-colors focus:outline-hidden"
            tabIndex={-1}
          >
            © 2026 Novaflow Inc. All rights reserved.
          </a>
        </p>
      </footer>
    </div>
  );
}
