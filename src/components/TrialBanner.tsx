import { CalendarClock, Zap } from "lucide-react";
import type { TrialStatus } from "@/lib/billing";
import { CURRENCIES, formatMoney, type CurrencyCode } from "@/lib/currency";

const PLAN_LIST = ["Starter", "Growth", "Business Pro"] as const;

function priceOf(plan: string, currency: CurrencyCode): number {
  const p = CURRENCIES[currency].prices;
  if (plan === "Starter") return p.starter;
  if (plan === "Growth") return p.growth;
  return p.business;
}

export function TrialBanner({ trial, onUpgrade }: { trial: TrialStatus; onUpgrade: () => void }) {
  const progress = Math.min(100, ((15 - trial.daysLeft) / 15) * 100);
  const tone = trial.expired
    ? "border-destructive/50"
    : trial.daysLeft <= 3
      ? "border-warning/50"
      : "border-primary/40";
  const currency = trial.currency ?? "INR";
  const cur = CURRENCIES[currency];
  const planPrices = PLAN_LIST.map((p) => formatMoney(priceOf(p, currency), currency)).join(" / ");

  return (
    <section
      aria-label="Free trial status"
      className={`flex flex-col gap-4 rounded-2xl border bg-card/70 p-4 backdrop-blur md:flex-row md:items-center md:justify-between ${tone}`}
    >
      <div className="flex min-w-0 gap-3">
        <CalendarClock
          className={`mt-0.5 h-5 w-5 shrink-0 ${trial.expired ? "text-destructive" : "text-primary"}`}
        />
        <div className="min-w-0">
          <p className="font-semibold">
            {trial.expired
              ? "Free Trial Expired"
              : `Free Trial Active: ${trial.daysLeft} ${trial.daysLeft === 1 ? "Day" : "Days"} Remaining`}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground text-pretty">
            After 15 days, your selected plan ({planPrices}/mo) will apply to continue uninterrupted
            AI audits. Your plan:{" "}
            <span className="font-medium text-foreground">
              {trial.plan} — {formatMoney(trial.price, currency)}/mo
            </span>
            {" · "}
            {trial.expired ? "Ended" : "Ends"}{" "}
            {trial.endsAt.toLocaleDateString(cur.locale, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
          <div
            className="mt-3 h-1.5 w-full max-w-xs rounded-full bg-secondary"
            role="progressbar"
            aria-label="Trial days used"
            aria-valuemin={0}
            aria-valuemax={15}
            aria-valuenow={15 - trial.daysLeft}
          >
            <div
              className={`h-1.5 rounded-full ${trial.expired ? "bg-destructive" : "bg-primary"}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
      <button
        onClick={onUpgrade}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-glow hover:-translate-y-0.5"
      >
        <Zap className="h-4 w-4" />
        Upgrade / Activate Plan Now
      </button>
    </section>
  );
}
