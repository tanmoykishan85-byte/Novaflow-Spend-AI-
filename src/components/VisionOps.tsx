import {
  Bot,
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Globe,
  ListChecks,
  Loader2,
  Mail,
  MessageCircle,
  Mic,
  MicOff,
  PenSquare,
  RotateCcw,
  Send,
  Trash2,
  UserPlus,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { waLink, type Lead } from "@/lib/leads";

type SubTab = "post" | "outreach" | "plan" | "chat" | "queue";
type Language = "Hinglish" | "English";
type Platform = "LinkedIn" | "X (Twitter)" | "WhatsApp" | "Reddit" | "Product Hunt";
type Channel = "WhatsApp" | "Email" | "LinkedIn DM";
type QueueStatus = "Draft" | "Approved" | "Sent / Posted";

interface QueueItem {
  id: string;
  kind: "Post" | "Outreach" | "Follow-Up" | "Action Plan";
  label: string;
  channel: string;
  content: string;
  phone?: string;
  status: QueueStatus;
  createdAt: string;
}

interface SourceCitation {
  url: string;
  title?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  sources?: SourceCitation[];
}

const QUEUE_KEY = "novaflow_vision_queue";

function loadQueue(): QueueItem[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "[]");
    return Array.isArray(raw) ? (raw as QueueItem[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(items: QueueItem[]) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function getAppOrigin(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

function buildShareUrl(channel: string, text: string, phone?: string): string | null {
  const encoded = encodeURIComponent(text);
  const origin = encodeURIComponent(getAppOrigin());
  if (channel === "WhatsApp") {
    return phone ? waLink(phone, text) : `https://api.whatsapp.com/send?text=${encoded}`;
  }
  if (channel === "X (Twitter)") {
    return `https://twitter.com/intent/tweet?text=${encoded}`;
  }
  if (channel === "LinkedIn" || channel === "LinkedIn DM") {
    return `https://www.linkedin.com/sharing/share-offsite/?url=${origin}`;
  }
  if (channel === "Email") {
    const lines = text.split("\n");
    const subjectLine = lines.find((l) => /^subject:/i.test(l.trim()));
    const subject = subjectLine
      ? subjectLine.replace(/^subject:\s*/i, "").trim()
      : "Novaflow Spend AI";
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encoded}`;
  }
  return null;
}

async function callVisionFull(
  body: Record<string, unknown>,
): Promise<{ output: string; sources?: SourceCitation[] }> {
  const res = await fetch("/api/vision", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    output?: string;
    sources?: SourceCitation[];
    error?: string;
  };
  if (!res.ok || !data.output) {
    throw new Error(data.error || "Vision could not respond right now. Please try again.");
  }
  return { output: data.output, sources: data.sources };
}

async function callVision(body: Record<string, unknown>): Promise<string> {
  const { output } = await callVisionFull(body);
  return output;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
  return typeof ctor === "function" ? (ctor as new () => SpeechRecognitionLike) : null;
}

export function VisionOps({ leads }: { leads: Lead[] }) {
  const [subTab, setSubTab] = useState<SubTab>("post");
  const [language, setLanguage] = useState<Language>("Hinglish");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Queue state
  const [queue, setQueue] = useState<QueueItem[]>([]);

  // Post builder state
  const [platform, setPlatform] = useState<Platform>("LinkedIn");
  const [audience, setAudience] = useState("Chartered Accountants & SME business owners");
  const [topic, setTopic] = useState("");
  const [postOutput, setPostOutput] = useState("");

  // Outreach state
  const [outreachMode, setOutreachMode] = useState<"outreach" | "followup">("outreach");
  const [channel, setChannel] = useState<Channel>("WhatsApp");
  const [prospectName, setProspectName] = useState("");
  const [company, setCompany] = useState("");
  const [industry, setIndustry] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [outreachOutput, setOutreachOutput] = useState("");

  // 7-day plan state
  const [target, setTarget] = useState("Local CA firms & wholesale/retail business owners");
  const [region, setRegion] = useState("Global (online)");
  const [planOutput, setPlanOutput] = useState("");

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [webSearch, setWebSearch] = useState(true);
  const [deepThink, setDeepThink] = useState(true);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const INITIAL_GREETING: ChatMessage = {
    role: "assistant",
    text: "Hey — main Vision hoon (Gemini + Live Web Search). Koi bhi sawal pucho — general knowledge, latest news, coding, math, business, GST, Hindi/Hinglish/English ya Novaflow drafts — sab bata dunga.",
  };
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);

  useEffect(() => {
    setQueue(loadQueue());
    setVoiceSupported(getSpeechRecognitionCtor() !== null);
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const updateQueue = (next: QueueItem[]) => {
    setQueue(next);
    saveQueue(next);
  };

  const addToQueue = (
    kind: QueueItem["kind"],
    label: string,
    ch: string,
    content: string,
    contactPhone?: string,
  ) => {
    if (!content.trim()) return;
    const item: QueueItem = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      label,
      channel: ch,
      content: content.trim(),
      phone: contactPhone?.trim() || undefined,
      status: "Draft",
      createdAt: new Date().toISOString(),
    };
    updateQueue([item, ...queue]);
    setCopiedId(`saved_${kind}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError("Could not copy automatically. Please select the text and copy manually.");
    }
  };

  const handleGeneratePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const output = await callVision({
        mode: "post",
        platform,
        audience,
        language,
        topic,
        appUrl: getAppOrigin(),
      });
      setPostOutput(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate post.");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateOutreach = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const output = await callVision(
        outreachMode === "outreach"
          ? {
              mode: "outreach",
              channel,
              prospectName,
              company,
              industry,
              note,
              language,
              appUrl: getAppOrigin(),
            }
          : {
              mode: "followup",
              channel,
              prospectName,
              company,
              context: note,
              language,
              appUrl: getAppOrigin(),
            },
      );
      setOutreachOutput(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate message.");
    } finally {
      setBusy(false);
    }
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const output = await callVision({
        mode: "plan",
        target,
        region,
        language,
      });
      setPlanOutput(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate action plan.");
    } finally {
      setBusy(false);
    }
  };

  const sendChat = async (textToSend?: string) => {
    const msg = (textToSend ?? chatInput).trim();
    if (!msg || busy) return;
    setChatInput("");
    setError(null);
    const nextHistory: ChatMessage[] = [...chatMessages, { role: "user", text: msg }];
    setChatMessages(nextHistory);
    setBusy(true);
    try {
      const { output, sources } = await callVisionFull({
        mode: "chat",
        message: msg,
        language,
        appUrl: getAppOrigin(),
        webSearch,
        thinkingLevel: deepThink ? "high" : "low",
        history: chatMessages.slice(-16).map((m) => ({ role: m.role, text: m.text })),
      });
      setChatMessages([...nextHistory, { role: "assistant", text: output, sources }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vision could not reply right now.");
    } finally {
      setBusy(false);
    }
  };

  const toggleVoice = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = language === "Hinglish" ? "en-IN" : "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) setChatInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const applyLead = (lead: Lead) => {
    setProspectName(lead.name);
    setCompany(lead.company);
    setPhone(lead.phone);
    setChannel("WhatsApp");
    setIndustry(`${lead.plan} plan trial lead`);
    setNote(`Signed up for the ${lead.plan} free trial (${lead.currency}).`);
  };

  const postShareHref = postOutput ? buildShareUrl(platform, postOutput) : null;
  const outreachShareHref = outreachOutput
    ? buildShareUrl(channel, outreachOutput, phone || undefined)
    : null;

  return (
    <div className="mt-6 space-y-6">
      {/* Top Vision Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-card p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
            <Bot className="h-6 w-6" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-foreground">Vision Ops Studio</h3>
            <p className="text-xs text-muted-foreground max-w-xl">
              Private AI assistant for drafting honest posts, personalized outreach, follow-ups
              &amp; daily growth plans. You review and click send from your own accounts — zero spam
              bots.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-1 text-xs">
          {(["Hinglish", "English"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                language === lang
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["post", "Write Post", PenSquare],
            ["outreach", "Outreach & Follow-Up", UserPlus],
            ["plan", "7-Day Client Plan", CalendarDays],
            ["chat", "Ask Vision", Bot],
            ["queue", `Draft Queue (${queue.length})`, ListChecks],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSubTab(id);
              setError(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              subTab === id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* WRITE POST */}
      {subTab === "post" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleGeneratePost}
            className="space-y-4 rounded-2xl border border-border bg-card p-5"
          >
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Platform</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["LinkedIn", "X (Twitter)", "WhatsApp", "Reddit", "Product Hunt"] as const).map(
                  (p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatform(p)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        platform === p
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="vision-audience"
                className="text-xs font-semibold text-muted-foreground"
              >
                Target Audience
              </label>
              <input
                id="vision-audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                placeholder="e.g. Small business owners, CA firms, startup founders"
              />
            </div>

            <div>
              <label htmlFor="vision-topic" className="text-xs font-semibold text-muted-foreground">
                Custom Angle or Topic (Optional)
              </label>
              <textarea
                id="vision-topic"
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                placeholder="e.g. Honest founder intro asking 5 business owners to test Novaflow on a sample Excel sheet"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-glow disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PenSquare className="h-4 w-4" />
              )}
              {busy ? "Writing honest post..." : "Generate Post"}
            </button>
          </form>

          <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
              <span className="text-xs font-semibold text-muted-foreground">
                Ready Draft ({platform}) — Edit before posting
              </span>
              {postOutput && (
                <button
                  type="button"
                  onClick={() => copyText(postOutput, "post")}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
                >
                  {copiedId === "post" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              )}
            </div>

            <textarea
              value={postOutput}
              onChange={(e) => setPostOutput(e.target.value)}
              rows={10}
              placeholder="Your generated post will appear here. Review and tweak it before posting."
              className="mt-3 flex-1 rounded-lg border border-input bg-background p-3 text-sm leading-relaxed outline-hidden focus:border-primary"
            />

            {postOutput && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    addToQueue(
                      "Post",
                      `${platform} — ${audience.slice(0, 32)}`,
                      platform,
                      postOutput,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/20"
                >
                  {copiedId === "saved_Post" ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                    </>
                  ) : (
                    <>
                      <ListChecks className="h-3.5 w-3.5" /> Save to Queue
                    </>
                  )}
                </button>

                {postShareHref && (
                  <a
                    href={postShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-glow"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open {platform}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* OUTREACH & FOLLOW-UP */}
      {subTab === "outreach" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleGenerateOutreach}
            className="space-y-4 rounded-2xl border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-lg border border-border bg-background p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setOutreachMode("outreach")}
                  className={`rounded-md px-3 py-1 font-medium ${
                    outreachMode === "outreach"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  First Message
                </button>
                <button
                  type="button"
                  onClick={() => setOutreachMode("followup")}
                  className={`rounded-md px-3 py-1 font-medium ${
                    outreachMode === "followup"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Follow-Ups
                </button>
              </div>

              <div className="flex gap-1.5">
                {(["WhatsApp", "Email", "LinkedIn DM"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChannel(c)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      channel === c
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {leads.length > 0 && (
              <div>
                <span className="text-xs font-semibold text-muted-foreground">
                  Quick-fill from saved leads:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {leads.slice(0, 6).map((l) => (
                    <button
                      key={`${l.createdAt}-${l.phone}`}
                      type="button"
                      onClick={() => applyLead(l)}
                      className="rounded-md border border-border bg-background px-2.5 py-1 text-xs hover:border-primary/50"
                    >
                      {l.name} ({l.company})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="p-name" className="text-xs font-semibold text-muted-foreground">
                  Prospect Name
                </label>
                <input
                  id="p-name"
                  value={prospectName}
                  onChange={(e) => setProspectName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="p-company" className="text-xs font-semibold text-muted-foreground">
                  Company / Firm
                </label>
                <input
                  id="p-company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Sharma Trading Co."
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="p-industry" className="text-xs font-semibold text-muted-foreground">
                  Industry / Role
                </label>
                <input
                  id="p-industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. CA firm, Logistics, Retail"
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="p-phone" className="text-xs font-semibold text-muted-foreground">
                  WhatsApp Number (Optional)
                </label>
                <input
                  id="p-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label htmlFor="p-note" className="text-xs font-semibold text-muted-foreground">
                Context / Pain Point (Optional)
              </label>
              <textarea
                id="p-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Manages multiple vendor invoices in Excel/Tally every month"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-glow disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {busy
                ? "Drafting message..."
                : outreachMode === "outreach"
                  ? "Draft Personalized Message"
                  : "Draft Day 3 & Day 7 Follow-Ups"}
            </button>
          </form>

          <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
              <span className="text-xs font-semibold text-muted-foreground">
                Drafted {channel} Message — Review before sending
              </span>
              {outreachOutput && (
                <button
                  type="button"
                  onClick={() => copyText(outreachOutput, "outreach")}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
                >
                  {copiedId === "outreach" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              )}
            </div>

            <textarea
              value={outreachOutput}
              onChange={(e) => setOutreachOutput(e.target.value)}
              rows={10}
              placeholder="Your personalized outreach message will appear here."
              className="mt-3 flex-1 rounded-lg border border-input bg-background p-3 text-sm leading-relaxed outline-hidden focus:border-primary"
            />

            {outreachOutput && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    addToQueue(
                      outreachMode === "outreach" ? "Outreach" : "Follow-Up",
                      `${prospectName || "Prospect"}${company ? ` · ${company}` : ""}`,
                      channel,
                      outreachOutput,
                      phone,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/20"
                >
                  {copiedId === "saved_Outreach" || copiedId === "saved_Follow-Up" ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                    </>
                  ) : (
                    <>
                      <ListChecks className="h-3.5 w-3.5" /> Save to Queue
                    </>
                  )}
                </button>

                {outreachShareHref && (
                  <a
                    href={outreachShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-glow"
                  >
                    {channel === "WhatsApp" ? (
                      <MessageCircle className="h-3.5 w-3.5" />
                    ) : channel === "Email" ? (
                      <Mail className="h-3.5 w-3.5" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5" />
                    )}
                    Open in {channel}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7-DAY PLAN */}
      {subTab === "plan" && (
        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <form
            onSubmit={handleGeneratePlan}
            className="space-y-4 rounded-2xl border border-border bg-card p-5 h-fit"
          >
            <div>
              <label htmlFor="plan-target" className="text-xs font-semibold text-muted-foreground">
                Who do you want as your first clients?
              </label>
              <input
                id="plan-target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="plan-region" className="text-xs font-semibold text-muted-foreground">
                City / Market
              </label>
              <input
                id="plan-region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-glow disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CalendarDays className="h-4 w-4" />
              )}
              {busy ? "Building plan..." : "Create 7-Day Action Plan"}
            </button>
          </form>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
              <span className="text-xs font-semibold text-muted-foreground">Your 7-Day Plan</span>
              {planOutput && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(planOutput, "plan")}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
                  >
                    {copiedId === "plan" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addToQueue("Action Plan", target.slice(0, 40), "Plan", planOutput)
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                  >
                    {copiedId === "saved_Action Plan" ? "Saved" : "Save"}
                  </button>
                </div>
              )}
            </div>

            {planOutput ? (
              <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {planOutput}
              </div>
            ) : (
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Generate a practical 7-day checklist tailored to your target market (no ads or spam
                required).
              </p>
            )}
          </div>
        </div>
      )}

      {/* ASK VISION CHAT */}
      {subTab === "chat" && (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWebSearch((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  webSearch
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Web Search {webSearch ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={() => setDeepThink((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  deepThink
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {deepThink ? <Brain className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                {deepThink ? "Deep Mode" : "Fast Mode"}
              </button>
            </div>
            {chatMessages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setChatMessages([INITIAL_GREETING]);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" />
                New Chat
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              "Aaj ki top AI aur tech news kya hain?",
              "Explain GST composition scheme in simple Hinglish",
              "Write a Python function to remove duplicate rows in Excel",
              "Client says pricing is too high — calm reply",
            ].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => sendChat(quick)}
                disabled={busy}
                className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground disabled:opacity-50"
              >
                {quick}
              </button>
            ))}
          </div>

          <div className="max-h-[460px] space-y-3 overflow-y-auto rounded-xl border border-border/60 bg-background p-4">
            {chatMessages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "whitespace-pre-wrap bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>
                  {m.role === "assistant" && m.sources && m.sources.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
                      {m.sources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-[220px] items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-primary hover:bg-primary/10"
                        >
                          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{s.title || s.url}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  {webSearch ? "Searching & thinking..." : "Vision is thinking..."}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChat();
            }}
            className="flex items-center gap-2"
          >
            {voiceSupported && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={listening ? "Stop voice input" : "Start voice input"}
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition ${
                  listening
                    ? "border-destructive bg-destructive/15 text-destructive"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask anything — news, coding, math, GST, business, Hinglish ya English..."
              className="flex-1 rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-hidden focus:border-primary"
            />
            <button
              type="submit"
              disabled={busy || !chatInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-glow disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      )}

      {/* SAVED QUEUE */}
      {subTab === "queue" && (
        <div className="space-y-4">
          {queue.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No saved drafts yet. Generate a post, outreach message, or 7-day plan and click{" "}
              <strong>Save to Queue</strong>.
            </div>
          ) : (
            queue.map((item) => {
              const shareHref = buildShareUrl(item.channel, item.content, item.phone);
              return (
                <div
                  key={item.id}
                  className="space-y-3 rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                        {item.kind}
                      </span>
                      <span className="text-sm font-semibold text-foreground">{item.label}</span>
                      <span className="text-xs text-muted-foreground">· {item.channel}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={item.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as QueueStatus;
                          updateQueue(
                            queue.map((q) => (q.id === item.id ? { ...q, status: nextStatus } : q)),
                          );
                        }}
                        className="rounded-lg border border-input bg-background px-2 py-1 text-xs outline-hidden focus:border-primary"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Approved">Approved</option>
                        <option value="Sent / Posted">Sent / Posted</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => copyText(item.content, item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-accent"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                          </>
                        ) : (
                          <>
                            <ClipboardCopy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>

                      {shareHref && (
                        <a
                          href={shareHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary-glow"
                        >
                          <ExternalLink className="h-3 w-3" /> Open
                        </a>
                      )}

                      <button
                        type="button"
                        aria-label="Delete draft"
                        onClick={() => updateQueue(queue.filter((q) => q.id !== item.id))}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="whitespace-pre-wrap rounded-lg border border-border/60 bg-background p-3 text-xs leading-relaxed text-muted-foreground">
                    {item.content}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
