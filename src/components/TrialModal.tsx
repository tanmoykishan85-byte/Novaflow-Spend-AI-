import { useNavigate } from "@tanstack/react-router";
import { CheckCircle2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { leadSchema, PLAN_NAMES, planLabel, planPrice, saveLead, type Plan } from "@/lib/leads";
import { saveTrial } from "@/lib/billing";
import { useCurrency } from "@/components/CurrencySwitcher";
import { CURRENCIES, formatCurrency, regional } from "@/lib/currency";

export function TrialModal({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const navigate = useNavigate();
  const { currency } = useCurrency();
  const [form, setForm] = useState({
    name: "",
    company: "",
    phone: "",
    plan: plan as string,
    currency,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const reg = regional(currency);
  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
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
    setDone(true);
    setTimeout(() => void navigate({ to: "/demo" }), 1600);
  };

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
          {done ? (
            <motion.div
              key="done"
              className="py-8 text-center"
              role="status"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
                className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/15"
              >
                <CheckCircle2 className="h-9 w-9 text-primary" />
              </motion.div>
              <p className="mt-4 text-lg font-semibold">Your 15-Day Free Trial is activated!</p>
              <p className="mt-1 text-sm text-muted-foreground">Launching your AI Dashboard…</p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={submit}
              noValidate
              className="flex flex-col gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="trial-title" className="text-xl font-bold">
                    Start your 15-day free trial
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    No credit card required. Takes 20 seconds.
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
                  placeholder="+1 555 123 4567"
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
                Activate Free Trial &amp; Launch Dashboard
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
