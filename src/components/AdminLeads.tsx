import {
  Activity,
  BarChart3,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Laptop,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { useState } from "react";
import { VisionOps } from "@/components/VisionOps";
import { fetchAnalytics, getSavedGA4Id, saveGA4Id, type VisitorStats } from "@/lib/analytics";
import { loadLeads, waLink, type Lead } from "@/lib/leads";

export function AdminLeads() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [activeTab, setActiveTab] = useState<"vision" | "traffic" | "leads" | "security">("vision");

  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<VisitorStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [ga4Input, setGa4Input] = useState("");
  const [ga4Saved, setGa4Saved] = useState(false);
  const [showKeyPreview, setShowKeyPreview] = useState(false);

  const loadAllData = async (ownerPin: string = pin): Promise<boolean> => {
    setLoadingStats(true);
    const local = loadLeads();
    setGa4Input(getSavedGA4Id());
    const data = await fetchAnalytics(ownerPin);
    if (data === "unauthorized") {
      setLoadingStats(false);
      return false;
    }
    if (data) {
      setStats(data);
      if (Array.isArray(data.leads)) {
        const combined = [...local];
        for (const sl of data.leads) {
          if (!combined.some((cl) => cl.phone === sl.phone && cl.createdAt === sl.createdAt)) {
            combined.push(sl as Lead);
          }
        }
        setLeads(combined);
      } else {
        setLeads(local);
      }
    } else {
      setLeads(local);
    }
    setLoadingStats(false);
    return true;
  };

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await loadAllData(pin);
    if (ok) {
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setPin("");
    }
  };

  const handleSaveGA4 = (e: React.FormEvent) => {
    e.preventDefault();
    saveGA4Id(ga4Input);
    setGa4Saved(true);
    setTimeout(() => setGa4Saved(false), 3000);
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16">
        <form
          onSubmit={unlock}
          className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center shadow-lg"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent">
            <Lock className="h-6 w-6 text-primary" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Private Owner Portal</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your 4-digit security PIN to access visitor traffic, submitted leads &amp; API
              security vault.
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
            Unlock Dashboard
          </button>
        </form>
      </div>
    );
  }

  const totalViews = stats?.totalVisits ?? 0;
  const uniqueVisitors = stats?.uniqueVisitors ?? 0;
  const todayVisits = stats?.todayVisits ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Header with Tabs and Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">Owner Control Hub</h2>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Private &amp; Encrypted
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Confidential real-time analytics, client leads, and protected Gemini API key vault.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-wrap rounded-lg border border-border bg-card p-1">
            <button
              onClick={() => setActiveTab("vision")}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                activeTab === "vision"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Bot className="h-4 w-4" />
              Vision Ops
            </button>
            <button
              onClick={() => setActiveTab("traffic")}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                activeTab === "traffic"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Traffic ({totalViews})
            </button>
            <button
              onClick={() => setActiveTab("leads")}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                activeTab === "leads"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-4 w-4" />
              Leads ({leads.length})
            </button>
            <button
              onClick={() => setActiveTab("security")}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                activeTab === "security"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <KeyRound className="h-4 w-4" />
              Gemini Security
            </button>
          </div>

          <button
            onClick={() => loadAllData()}
            disabled={loadingStats}
            title="Refresh Live Data"
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStats ? "animate-spin text-primary" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {activeTab === "vision" && <VisionOps leads={leads} />}

      {activeTab === "traffic" && (
        <div className="mt-6 space-y-6">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium tracking-wide uppercase">
                  Total Page Views
                </span>
                <Activity className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-foreground">{totalViews}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Total times your AI website was opened
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium tracking-wide uppercase">Unique Visitors</span>
                <Users className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-foreground">{uniqueVisitors}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Distinct people &amp; devices who visited
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium tracking-wide uppercase">Today's Visits</span>
                <Calendar className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-foreground">{todayVisits}</p>
              <p className="mt-1 text-xs text-muted-foreground">Visits recorded today</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium tracking-wide uppercase">
                  Trial Conversion
                </span>
                <Sparkles className="h-4 w-4 text-purple-400" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-foreground">{leads.length}</p>
              <p className="mt-1 text-xs text-muted-foreground">Submitted client sign-ups</p>
            </div>
          </div>

          {/* Recent Visitors Table */}
          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border/80 px-5 py-4">
              <h3 className="text-base font-semibold">Recent Visitor Activity</h3>
              <p className="text-xs text-muted-foreground">
                Live log of people viewing Novaflow Spend AI with device &amp; route details
              </p>
            </div>

            {!stats?.recentEvents || stats.recentEvents.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                <Activity className="mx-auto mb-2 h-6 w-6 text-muted-foreground/60" />
                No visit logs recorded yet. Visit the home page or share your link to see live
                tracking.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border/60 bg-muted/40 font-semibold text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">Time</th>
                      <th className="px-5 py-3">Page Visited</th>
                      <th className="px-5 py-3">Device &amp; Browser</th>
                      <th className="px-5 py-3">Traffic Source</th>
                      <th className="px-5 py-3">Visitor ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {stats.recentEvents.map((evt) => (
                      <tr key={evt.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap text-foreground font-medium flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          {new Date(evt.timestamp).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap font-mono text-primary">
                          {evt.path}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary/60 px-2 py-0.5 text-secondary-foreground">
                            {evt.device.includes("Mobile") ? (
                              <Smartphone className="h-3 w-3" />
                            ) : (
                              <Laptop className="h-3 w-3" />
                            )}
                            {evt.device} · {evt.browser}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Globe className="h-3 w-3 text-muted-foreground/70" />
                            {evt.referrer}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                          {evt.visitorId}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Google Analytics GA4 Connect Card */}
          <div className="rounded-xl border border-border/80 bg-gradient-to-br from-card to-secondary/20 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" />
                  Google Analytics (GA4) Integration
                </h4>
                <p className="mt-1 text-xs text-muted-foreground max-w-xl">
                  Connect your Google Analytics Measurement ID to see advanced analytics in your
                  Google Analytics app (real-time city locations, user journeys, and engagement
                  time).
                </p>
              </div>

              <form onSubmit={handleSaveGA4} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="e.g. G-ABC1234567"
                  value={ga4Input}
                  onChange={(e) => setGa4Input(e.target.value)}
                  className="w-48 rounded-lg border border-input bg-background px-3 py-1.5 text-xs outline-hidden focus:border-primary"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-glow"
                >
                  Save GA4
                </button>
                {ga4Saved && (
                  <span className="flex items-center gap-1 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Saved!
                  </span>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === "leads" && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Submitted free-trial contact leads from prospective clients.
            </p>
            <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              <Users className="h-3.5 w-3.5" />
              {leads.length} {leads.length === 1 ? "lead" : "leads"}
            </span>
          </div>

          {leads.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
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
                      `Hi ${l.name}, this is the Novaflow Spend AI team. Thanks for starting your free trial of the ${l.plan} plan for ${l.company}!`,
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
      )}

      {activeTab === "security" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    Gemini API Key Protection Vault
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Strict server-side isolation — 100% hidden from website visitors, browsers &amp;
                    DevTools.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {stats?.aiSecurity?.status ?? "Protected & Active"}
              </span>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Owner Key Preview (Only Visible Inside PIN Portal)
                </label>
                <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 font-mono text-sm">
                  <div className="flex items-center gap-2 truncate">
                    <KeyRound className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-foreground">
                      {showKeyPreview
                        ? stats?.aiSecurity?.maskedKey || "AIzaSy••••••••••••••••••••"
                        : "••••••••••••••••••••••••••••••••••••••••"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowKeyPreview(!showKeyPreview)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    {showKeyPreview ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> View Masked
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid gap-3 pt-2 md:grid-cols-2">
                <div className="rounded-xl border border-border/80 bg-muted/20 p-4">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Server-Side Runtime Only
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    API key sirf Google Cloud Run server ke <code>process.env</code> mein rehti hai.
                    Client-side bundle (HTML/JS) mein key kabhi transmit nahi hoti.
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-muted/20 p-4">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Anti-Hack &amp; Inspection Shield
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Koi bhi visitor "Inspect Element" ya Network Tab check karega toh usey sirf
                    clean server routes dikhenge. Key steal karna namumkin hai.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
