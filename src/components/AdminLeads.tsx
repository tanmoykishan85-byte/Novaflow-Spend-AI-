import { Lock, MessageCircle, Users } from "lucide-react";
import { useState } from "react";
import { loadLeads, waLink, type Lead } from "@/lib/leads";

const ADMIN_PIN = "1210";

export function AdminLeads() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);

  const unlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === ADMIN_PIN) {
      setLeads(loadLeads());
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setPin("");
    }
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16">
        <form
          onSubmit={unlock}
          className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent">
            <Lock className="h-6 w-6 text-primary" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Admin Leads</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your 4-digit admin PIN to view submitted leads.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ""));
              setError(false);
            }}
            aria-label="Admin PIN"
            aria-invalid={error}
            autoFocus
            className="w-40 rounded-lg border border-input bg-background px-3 py-2.5 text-center text-lg tracking-[0.5em] outline-hidden focus:border-primary"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              Incorrect PIN. Try again.
            </p>
          )}
          <button
            type="submit"
            disabled={pin.length !== 4}
            className="w-full rounded-lg bg-primary py-2.5 font-semibold text-primary-foreground hover:bg-primary-glow disabled:opacity-50"
          >
            Unlock
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Company Leads</h2>
          <p className="text-sm text-muted-foreground">Free-trial sign-ups saved on this device.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
          <Users className="h-4 w-4" />
          {leads.length} {leads.length === 1 ? "lead" : "leads"}
        </span>
      </div>

      {leads.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
          No leads yet. They will appear here once visitors start a free trial.
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {leads.map((l) => (
            <li
              key={`${l.createdAt}-${l.phone}`}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l.company}</p>
                  <p className="truncate text-sm text-muted-foreground">{l.name}</p>
                </div>
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
                  {l.plan}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>{l.phone}</span>
                <time dateTime={l.createdAt}>
                  {new Date(l.createdAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </div>
              <a
                href={waLink(
                  l.phone,
                  `Hi ${l.name}, this is Tanmoy Kishan from Vexora AI. Thanks for starting your free trial of the ${l.plan} plan for ${l.company}!`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-glow"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
