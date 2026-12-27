import { Check, Copy, CreditCard, MessageCircle, QrCode, Smartphone, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { BILLING, upiUri, type TrialStatus } from "@/lib/billing";
import { waLink } from "@/lib/leads";
import { CURRENCIES, formatMoney, regional } from "@/lib/currency";

export function PaymentModal({ trial, onClose }: { trial: TrialStatus; onClose: () => void }) {
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(BILLING.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      /* ignore clipboard errors */
    }
  };

  const currency = trial.currency ?? "INR";
  const cur = CURRENCIES[currency];
  const reg = regional(currency);
  const amount = formatMoney(trial.price, currency);
  const ref = trial.company ? `${trial.company} - ${trial.plan}` : trial.plan;
  const message = `Hi, I'd like to activate the Novaflow Spend AI ${trial.plan} plan (${amount}/month)${trial.company ? ` for ${trial.company}` : ""}. Please share the invoice and payment details.`;
  const supportHref = BILLING.whatsapp
    ? waLink(BILLING.whatsapp, message)
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
  const isInr = currency === "INR";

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
        aria-labelledby="pay-title"
        className="glass-strong w-full max-w-md rounded-3xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="pay-title" className="text-xl font-bold">
              Activate your plan
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {trial.plan} · <span className="font-semibold text-foreground">{amount}/month</span>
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

        {isInr ? (
          <section className="mt-5 rounded-2xl border border-border bg-background/60 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <QrCode className="h-4 w-4 text-primary" />
              Pay Directly via UPI (PhonePe / GPay / Paytm)
            </h3>
            {BILLING.upiId ? (
              <div className="mt-3 space-y-3">
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                  <div className="shrink-0 rounded-xl bg-foreground p-2">
                    <QRCodeSVG
                      value={upiUri(trial.price, ref)}
                      size={132}
                      bgColor="transparent"
                      fgColor="currentColor"
                      className="text-background"
                      aria-label={`UPI QR code to pay ${amount}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <ol className="list-decimal space-y-1 pl-4 text-sm leading-relaxed text-muted-foreground">
                      <li>Open GPay, PhonePe, Paytm or any UPI app</li>
                      <li>Scan the QR or pay to the UPI ID below</li>
                      <li>Pay {amount} and share the screenshot on WhatsApp</li>
                    </ol>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5">
                      <span className="truncate font-mono text-xs text-foreground">
                        {BILLING.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyUpi()}
                        aria-label="Copy UPI ID"
                        className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/10"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="h-3 w-3" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                <a
                  href={upiUri(trial.price, ref)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary bg-primary/10 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
                >
                  <Smartphone className="h-4 w-4" />
                  Pay {amount} in UPI App
                </a>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                No personal payment details are published on this site. Hosted checkout for{" "}
                <span className="font-semibold text-foreground">{amount}/month</span> will be
                available here once enabled.
              </p>
            )}
          </section>
        ) : null}

        <section className="mt-3 rounded-2xl border border-border bg-background/60 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <CreditCard className="h-4 w-4 text-primary" />
            {isInr
              ? "Card, Netbanking or EMI (Razorpay)"
              : `Card, Wallet or Bank Transfer (${reg.payment[0]})`}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Pay securely with any card, wallet or bank transfer. A {reg.tax} invoice is emailed
            automatically.
          </p>
          {BILLING.razorpayLink ? (
            <a
              href={BILLING.razorpayLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-border py-2.5 text-sm font-semibold transition hover:bg-secondary"
            >
              Pay {amount} securely
            </a>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              Hosted payment gateway link is not yet connected.
            </p>
          )}
        </section>

        {BILLING.whatsapp ? (
          <a
            href={supportHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:bg-primary-glow hover:-translate-y-0.5"
          >
            <MessageCircle className="h-5 w-5" />
            Request Invoice / WhatsApp Billing Support
          </a>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:bg-primary-glow"
          >
            Back to Dashboard
          </button>
        )}
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Plans are activated as soon as your payment is confirmed. · {cur.flag} {currency}
        </p>
      </motion.div>
    </motion.div>
  );
}
