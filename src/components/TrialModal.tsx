import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MessageCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import {
  leadSchema,
  PLAN_NAMES,
  planLabel,
  planPrice,
  saveLead,
  waLink,
  type Plan,
} from "@/lib/leads";
import { BILLING, saveTrial, TRIAL_DAYS } from "@/lib/billing";
import { useCurrency } from "@/components/CurrencySwitcher";
import { CURRENCIES, formatCurrency, regional } from "@/lib/currency";

export function TrialModal({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const navigate = useNavigate();
  const { currency } = useCurrency();
  const [step, setStep] = useState<"details" | "billing" | "done">("details");
  const [form, setForm] = useState({
    name: "",
    company: "",
    phone: "",
    plan: plan as string,
    currency,
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const reg = regional(currency);
  const selectedPlan = form.plan as Plan;
  const price = planPrice(selectedPlan, currency);
  const formattedPrice = formatCurrency(price, currency);
  const zeroPrice = formatCurrency(0, currency);

  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleDetailsNext = (e: React.FormEvent) => {
    e.preventDefault();
    const r = leadSchema.safeParse(form);
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => {
        const k = String(i.path[0]);
        errs[k] ??= i.message;
      });
      setErrors(errs);
      return;
    }
    setErrors({});
    setStep("billing");
  };

  const handleConfirmTrial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      setTermsError("Please confirm the trial and renewal terms to continue.");
      return;
    }
    const r = leadSchema.safeParse(form);
    if (!r.success) {
      setStep("details");
      return;
    }
    const d = r.data;
    const lead = {
      name: d.name,
      company: d.company,
      phone: d.phone,
      plan: d.plan,
      currency,
      createdAt: new Date().toISOString(),
    };
    saveLead(lead);
    saveTrial({
      plan: d.plan as Plan,
      startedAt: lead.createdAt,
      currency,
      name: d.name,
      company: d.company,
      phone: d.phone,
    });
    setStep("done");
  };

  const billingVerifyMessage = `Hi, I'm starting the ${TRIAL_DAYS}-day free trial for Novaflow Spend AI (${selectedPlan} plan — ${formattedPrice}/month after trial) for ${form.company || "my business"}. Name: ${form.name}, Phone: ${form.phone}. Please send the payment/autopay setup link.`;
  const whatsappVerifyHref = BILLING.whatsapp
    ? waLink(BILLING.whatsapp, billingVerifyMessage)
    : `https://wa.me/?text=${encodeURIComponent(billingVerifyMessage)}`;

  const field =
    "mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-hidden focus:border-primary";
  const err = (k: string) =>
    errors[k] && <p className="mt-1 text-xs text-destructive">{errors[k]}</p>;

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-background/70 p-4 backdrop-blur-md"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trial-title"
        className="glass-strong w-full max-w-md rounded-3xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
      >
        <AnimatePresence mode="wait">
          {step === "done" ? (
            <motion.div
              key="done"
              className="py-4 text-center"
              role="status"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
            >
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/15">
                <CheckCircle2 className="h-9 w-9 text-primary" />
              </div>
              <p className="mt-4 text-lg font-bold">Your {TRIAL_DAYS}-Day Trial Is Ready</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {zeroPrice} due today. Open the dashboard below to explore your {TRIAL_DAYS}-day
                trial with sample data or your own CSV/Excel file.
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                {BILLING.whatsapp && (
                  <a
                    href={whatsappVerifyHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Confirm Setup on WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void navigate({ to: "/demo" })}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-glow"
                >
                  Open AI Dashboard
                </button>
              </div>
            </motion.div>
          ) : step === "billing" ? (
            <motion.form
              key="billing"
              onSubmit={handleConfirmTrial}
              className="flex flex-col gap-4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Step 2 of 2 · Billing Setup
                  </span>
                  <h2 id="trial-title" className="mt-0.5 text-xl font-bold">
                    Set up your trial billing
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={onClose}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Subscription Summary (Netflix-style) */}
              <div className="rounded-2xl border border-border bg-background/70 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Selected Plan</span>
                  <span className="font-semibold text-foreground">{selectedPlan}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-muted-foreground">Due Today ({TRIAL_DAYS}-day trial)</span>
                  <span className="font-bold text-emerald-500">{zeroPrice}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2">
                  <span className="text-muted-foreground">After {TRIAL_DAYS} days</span>
                  <span className="font-semibold text-foreground">{formattedPrice}/month</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Cancel anytime before Day {TRIAL_DAYS} on WhatsApp to avoid any renewal charge.
                </p>
              </div>

              {/* Hosted Secure Payment Method Box (never collects raw card/CVV on client) */}
              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 text-xs leading-relaxed">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <CreditCard className="h-4 w-4 text-primary" />
                  Card / UPI AutoPay Verification
                </div>
                {BILLING.razorpayLink ? (
                  <>
                    <p className="mt-1.5 text-muted-foreground">
                      Complete secure payment verification via our hosted Razorpay checkout (card
                      details are never stored on our servers).
                    </p>
                    <a
                      href={BILLING.razorpayLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary bg-primary/10 py-2.5 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Verify Card / UPI AutoPay Securely
                    </a>
                  </>
                ) : (
                  <div className="mt-1.5 space-y-2 text-muted-foreground">
                    <p>
                      For your security, we never collect raw card numbers or CVVs inside this form.
                      {BILLING.upiId ? (
                        <>
                          {` After ${TRIAL_DAYS} days, pay securely via UPI QR / PhonePe / GPay / Paytm directly from your dashboard (UPI ID: `}
                          <span className="font-mono font-medium text-foreground">
                            {BILLING.upiId}
                          </span>
                          ).
                        </>
                      ) : (
                        " Hosted payment checkout will be available once billing is connected. No personal payment details are collected now."
                      )}
                    </p>
                    {BILLING.whatsapp && (
                      <p className="flex items-center gap-1.5 text-foreground">
                        <Building2 className="h-3.5 w-3.5 text-primary" />
                        Billing Support: +91 {BILLING.whatsapp}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    setTermsError("");
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                />
                <span>
                  I agree to start the {TRIAL_DAYS}-day free trial ({zeroPrice} today) and
                  understand the {selectedPlan} plan is{" "}
                  <strong className="text-foreground">{formattedPrice}/month</strong> after the
                  trial unless I cancel beforehand.
                </span>
              </label>
              {termsError && <p className="text-xs text-destructive">{termsError}</p>}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep("details")}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-border px-3.5 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-glow"
                >
                  Start {TRIAL_DAYS}-Day Trial
                </button>
              </div>
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Zero raw card storage · Cancel anytime before renewal
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="details"
              onSubmit={handleDetailsNext}
              noValidate
              className="flex flex-col gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Step 1 of 2 · Account Details
                  </span>
                  <h2 id="trial-title" className="mt-0.5 text-xl font-bold">
                    Start your {TRIAL_DAYS}-day free trial
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {zeroPrice} due today · Review plan &amp; billing setup on the next step.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={onClose}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <label className="block text-sm font-medium">
                Full Name
                <input
                  className={field}
                  value={form.name}
                  onChange={set("name")}
                  maxLength={100}
                  autoComplete="name"
                  autoFocus
                  placeholder="e.g. Rahul Sharma"
                />
                {err("name")}
              </label>

              <label className="block text-sm font-medium">
                Company Name
                <input
                  className={field}
                  value={form.company}
                  onChange={set("company")}
                  maxLength={120}
                  autoComplete="organization"
                  placeholder="e.g. Sharma Traders Pvt. Ltd."
                />
                {err("company")}
              </label>

              <label className="block text-sm font-medium">
                Phone / WhatsApp
                <input
                  className={field}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  maxLength={20}
                  placeholder="+91 98765 43210"
                />
                {err("phone")}
              </label>

              <label className="block text-sm font-medium">
                Selected Plan
                <select className={field} value={form.plan} onChange={set("plan")}>
                  {PLAN_NAMES.map((p) => (
                    <option key={p} value={p}>
                      {planLabel(p, currency)} — {formatCurrency(planPrice(p, currency), currency)}
                      /month
                    </option>
                  ))}
                </select>
                {err("plan")}
              </label>

              <button
                type="submit"
                className="mt-2 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:bg-primary-glow hover:-translate-y-0.5"
              >
                Continue to Billing Setup
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Pricing in {CURRENCIES[currency].flag} {currency} · Works with {reg.accountingShort}
              </p>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
