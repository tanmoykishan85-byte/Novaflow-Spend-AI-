import { Calculator, ArrowRight, ShieldCheck, Sparkles, TrendingDown } from "lucide-react";
import { useState } from "react";
import { formatCurrency, type CurrencyCode } from "@/lib/currency";

interface LeakCalculatorProps {
  currency: CurrencyCode;
  onStartTrial: () => void;
}

export function LeakCalculator({ currency, onStartTrial }: LeakCalculatorProps) {
  // Base spend amount in local currency
  const defaultSpend = currency === "INR" ? 500000 : 25000;
  const maxSpend = currency === "INR" ? 5000000 : 250000;
  const step = currency === "INR" ? 50000 : 2500;

  const [monthlySpend, setMonthlySpend] = useState<number>(defaultSpend);
  const [leakRate, setLeakRate] = useState<number>(3);

  // Illustrative scenario estimate based on user-selected spend and leak rate
  const estimatedMonthlyLeak = Math.round(monthlySpend * (leakRate / 100));
  const annualSavings = estimatedMonthlyLeak * 12;
  const duplicates = Math.round(estimatedMonthlyLeak * 0.42);
  const priceHikes = Math.round(estimatedMonthlyLeak * 0.35);
  const penalties = estimatedMonthlyLeak - duplicates - priceHikes;

  return (
    <div className="rounded-3xl border border-primary/30 bg-gradient-to-b from-card to-card/60 p-6 md:p-10 shadow-2xl backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Calculator className="h-3.5 w-3.5" />
            Illustrative Savings Estimator
          </span>
          <h3 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl text-foreground">
            See How Small Leaks Add Up Over a Year
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Simple what-if calculator — actual results depend on your own uploaded books.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-secondary/80 px-4 py-2 text-xs font-medium text-secondary-foreground">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Assumed leak rate: {leakRate}%</span>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        {/* Left: Input Slider */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="spend-slider" className="text-sm font-semibold text-foreground">
                Your Monthly Business Operating Spend:
              </label>
              <span className="font-mono text-xl font-extrabold text-primary">
                {formatCurrency(monthlySpend, currency)}
                <span className="text-xs font-normal text-muted-foreground">/mo</span>
              </span>
            </div>

            <input
              id="spend-slider"
              type="range"
              min={step}
              max={maxSpend}
              step={step}
              value={monthlySpend}
              onChange={(e) => setMonthlySpend(Number(e.target.value))}
              className="mt-4 h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-secondary accent-primary"
            />

            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>{formatCurrency(step, currency)}</span>
              <span>{formatCurrency(maxSpend / 2, currency)}</span>
              <span>{formatCurrency(maxSpend, currency)}+</span>
            </div>
          </div>

          {/* Quick presets */}
          <div>
            <span className="text-xs text-muted-foreground">Quick Select:</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                currency === "INR" ? 200000 : 10000,
                currency === "INR" ? 500000 : 25000,
                currency === "INR" ? 1500000 : 75000,
                currency === "INR" ? 3000000 : 150000,
              ].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMonthlySpend(val)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    monthlySpend === val
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : "border-border bg-card/60 hover:bg-secondary"
                  }`}
                >
                  {formatCurrency(val, currency)}/mo
                </button>
              ))}
            </div>
          </div>

          {/* Leak rate selector */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Assumed waste / billing error rate:</span>
              <span className="font-mono font-semibold text-foreground">{leakRate}%</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 2, 3, 5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setLeakRate(r)}
                  className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                    leakRate === r
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : "border-border bg-card/60 hover:bg-secondary"
                  }`}
                >
                  {r}%
                </button>
              ))}
            </div>
          </div>

          {/* Breakdown cards */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-border/80 bg-background/50 p-3">
              <span className="text-[11px] font-medium text-muted-foreground">Duplicate Bills</span>
              <p className="mt-1 font-mono text-sm font-bold text-destructive">
                ~{formatCurrency(duplicates, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-background/50 p-3">
              <span className="text-[11px] font-medium text-muted-foreground">
                Vendor Price Hikes
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-amber-400">
                ~{formatCurrency(priceHikes, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-background/50 p-3">
              <span className="text-[11px] font-medium text-muted-foreground">
                GST/Bank Charges
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-purple-400">
                ~{formatCurrency(penalties, currency)}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Estimated Recoverable Profit */}
        <div className="flex flex-col justify-between rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 via-card to-secondary/30 p-6 md:p-8">
          <div>
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <TrendingDown className="h-4 w-4" />
              <span>Potential Annual Recovery</span>
            </div>
            <p className="mt-3 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
              {formatCurrency(annualSavings, currency)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Estimated unbilled leaks &amp; avoidable charges per year
            </p>

            <ul className="mt-6 space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Catches duplicate vendor invoices before payment</span>
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Flags sudden vendor price increases over past quarters</span>
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Instant automated PDF audit for executive leadership</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-4 border-t border-border/60">
            <button
              onClick={onStartTrial}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-center font-bold text-primary-foreground shadow-lg hover:bg-primary-glow hover:-translate-y-0.5 transition-all"
            >
              Start Free Audit To Recover This Cash
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              15-Day Free Trial · {formatCurrency(0, currency)} Due Today · Cancel Anytime
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
