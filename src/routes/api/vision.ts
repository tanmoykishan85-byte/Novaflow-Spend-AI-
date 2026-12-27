import { GoogleGenAI } from "@google/genai";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store, max-age=0",
};

const visionSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("post"),
    platform: z.enum(["LinkedIn", "X (Twitter)", "WhatsApp", "Reddit", "Product Hunt"]),
    audience: z.string().trim().min(2).max(120),
    language: z.enum(["English", "Hinglish"]),
    topic: z.string().trim().max(400).optional(),
    appUrl: z.string().trim().max(250).optional(),
  }),
  z.object({
    mode: z.literal("outreach"),
    channel: z.enum(["WhatsApp", "Email", "LinkedIn DM"]),
    prospectName: z.string().trim().max(120).optional(),
    company: z.string().trim().max(120).optional(),
    industry: z.string().trim().max(120).optional(),
    note: z.string().trim().max(400).optional(),
    language: z.enum(["English", "Hinglish"]),
    appUrl: z.string().trim().max(250).optional(),
  }),
  z.object({
    mode: z.literal("followup"),
    channel: z.enum(["WhatsApp", "Email", "LinkedIn DM"]),
    prospectName: z.string().trim().max(120).optional(),
    company: z.string().trim().max(120).optional(),
    context: z.string().trim().max(400).optional(),
    language: z.enum(["English", "Hinglish"]),
    appUrl: z.string().trim().max(250).optional(),
  }),
  z.object({
    mode: z.literal("plan"),
    target: z.string().trim().min(2).max(160),
    region: z.string().trim().max(120).optional(),
    language: z.enum(["English", "Hinglish"]),
  }),
  z.object({
    mode: z.literal("chat"),
    message: z.string().trim().min(1).max(4000),
    language: z.enum(["English", "Hinglish"]),
    appUrl: z.string().trim().max(250).optional(),
    webSearch: z.boolean().optional(),
    thinkingLevel: z.enum(["low", "medium", "high"]).optional(),
    history: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().max(4000),
        }),
      )
      .max(20)
      .optional(),
  }),
]);

const BASE_SYSTEM_INSTRUCTION = `You are Vision, the private founder assistant for Novaflow Spend AI.
What Novaflow Spend AI actually does:
- Web app where businesses and Chartered Accountants (CAs) upload Excel, CSV, or PDF ledger exports / invoices / bank statements.
- Analyzes spend, flags potential duplicate bills, vendor price hikes, unused subscriptions, and bank/tax penalties.
- Gives ranked cost-saving suggestions, interactive Q&A over uploaded data, and downloadable PDF audit reports.
- Supports multiple currencies (INR, USD, EUR, GBP, etc.) and includes a 15-day free trial.

Strict honesty rules:
- NEVER invent fake stats, fake customer counts, fake reviews, fake ratings (no "4.9/5", no "1,200+ SMEs", no "millions saved").
- Write like a real, credible early-stage founder: clear, grounded, respectful, zero spammy emojis or hype.
- Never claim you already posted to social media or already sent messages on the user's behalf.
- Keep outputs practical, concise, and ready to copy and send after the owner reviews them.`;

const CHAT_SYSTEM_INSTRUCTION = `You are Vision, an intelligent, versatile AI assistant powered by Gemini inside Novaflow Spend AI.
You can answer ANY question the user asks clearly, accurately, and thoroughly — including:
- General knowledge, current events & real-time facts (use Google Search grounding when live or recent info helps)
- Coding, debugging, math, science, research & step-by-step explanations
- Writing, editing, translation, emails, social posts, scripts & brainstorming
- Business strategy, accounting, GST/tax concepts, pricing & personal productivity
- Novaflow Spend AI product help, honest outreach drafts & growth planning (it audits CSV/Excel/PDF ledgers for duplicate bills, price hikes, waste & tax penalties, with multi-currency support and a 15-day free trial)

Rules:
- Match the user's language naturally: if they write in Hinglish, reply in clear Hinglish; if Hindi, reply in Hindi; if English, reply in crisp English.
- Give well-structured, direct, genuinely useful answers with zero filler or fluff.
- Be completely honest: never fabricate facts, statistics, fake reviews, or claim you performed external actions like sending messages or posting online.
- If a question depends on real-time info and search results are available, rely on them accurately.`;

type SourceCitation = { url: string; title?: string };

function extractSources(interaction: unknown): SourceCitation[] {
  const seen = new Set<string>();
  const out: SourceCitation[] = [];
  const steps = (interaction as { steps?: unknown[] })?.steps;
  if (!Array.isArray(steps)) return out;
  for (const step of steps) {
    const s = step as {
      type?: string;
      content?: Array<{
        type?: string;
        annotations?: Array<{ type?: string; url?: string; title?: string }>;
      }>;
    };
    if (s.type !== "model_output" || !Array.isArray(s.content)) continue;
    for (const block of s.content) {
      if (block.type !== "text" || !Array.isArray(block.annotations)) continue;
      for (const ann of block.annotations) {
        if (ann.type !== "url_citation" || !ann.url) continue;
        try {
          const parsed = new URL(ann.url);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") continue;
          const clean = parsed.toString();
          if (seen.has(clean)) continue;
          seen.add(clean);
          out.push({ url: clean, title: ann.title });
          if (out.length >= 6) return out;
        } catch {
          // ignore malformed citation URL
        }
      }
    }
  }
  return out;
}

function getClient(): GoogleGenAI | null {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function safeAppUrl(url?: string): string {
  if (!url) return "your live Novaflow Spend AI link";
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // ignore invalid url
  }
  return "your live Novaflow Spend AI link";
}

function formatErrorResponse(error: unknown): Response {
  const raw = error instanceof Error ? error.message : "";
  const lower = raw.toLowerCase();

  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return new Response(
      JSON.stringify({
        error:
          "AI request limit reached right now. Please wait a moment and try again, or check your plan in Settings > Secrets.",
      }),
      { status: 429, headers: JSON_HEADERS },
    );
  }
  if (
    lower.includes("403") ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid")
  ) {
    return new Response(
      JSON.stringify({
        error:
          "The configured AI service key could not be verified. Please check Settings > Secrets.",
      }),
      { status: 502, headers: JSON_HEADERS },
    );
  }

  return new Response(
    JSON.stringify({
      error: "Vision could not generate a response right now. Please try again in a few seconds.",
    }),
    { status: 500, headers: JSON_HEADERS },
  );
}

export const Route = createFileRoute("/api/vision")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const ai = getClient();
          if (!ai) {
            return new Response(
              JSON.stringify({
                error:
                  "AI assistant is not configured on the server yet. Please check Settings > Secrets.",
              }),
              { status: 503, headers: JSON_HEADERS },
            );
          }

          const rawBody = await request.json().catch(() => null);
          const parsed = visionSchema.safeParse(rawBody);
          if (!parsed.success) {
            return new Response(
              JSON.stringify({ error: "Please check your inputs and try again." }),
              { status: 400, headers: JSON_HEADERS },
            );
          }

          const payload = parsed.data;
          const langNote =
            payload.language === "Hinglish"
              ? "Write naturally in clear Hinglish (Hindi written in Roman script, professional and friendly)."
              : "Write in crisp, natural English.";

          let prompt = "";
          if (payload.mode === "post") {
            const url = safeAppUrl(payload.appUrl);
            prompt = `Task: Write a genuine, non-salesy ${payload.platform} post for Novaflow Spend AI.
Target audience: ${payload.audience}.
App link to include naturally: ${url}.
Optional topic/angle: ${payload.topic || "Share honestly why we built this tool and invite 3–5 businesses or CAs to test it with a sample file and give honest feedback."}.
Language rule: ${langNote}
Format:
- Start with 1 short honest hook line.
- Body: concise, concrete, easy to scan (appropriate length for ${payload.platform}).
- End with a low-pressure call to action asking for feedback or a test run.
- Do NOT add fake testimonials, fake numbers, or hype words.`;
          } else if (payload.mode === "outreach") {
            const url = safeAppUrl(payload.appUrl);
            prompt = `Task: Write a short, polite, personalized ${payload.channel} outreach message from the founder of Novaflow Spend AI.
Prospect name: ${payload.prospectName || "there"}.
Company: ${payload.company || "their business"}.
Industry / role: ${payload.industry || "SME / Accounting"}.
Extra context: ${payload.note || "Offer to let them try it free on one sample Excel/CSV export and share honest feedback."}.
App link: ${url}.
Language rule: ${langNote}
Rules:
- Keep it under 90 words for WhatsApp/LinkedIn DM, or under 140 words with a plain Subject line for Email.
- Sound like a real person writing individually, never like a mass template.`;
          } else if (payload.mode === "followup") {
            const url = safeAppUrl(payload.appUrl);
            prompt = `Task: Write two respectful follow-up messages for ${payload.channel} (Day 3 follow-up and Day 7 final soft check-in).
Prospect name: ${payload.prospectName || "there"}.
Company: ${payload.company || "their business"}.
Previous context: ${payload.context || "Sent initial intro about Novaflow Spend AI and offered a free test run."}.
App link: ${url}.
Language rule: ${langNote}
Format clearly with headings "Day 3 Follow-Up:" and "Day 7 Final Check-In:". Keep each short and pressure-free.`;
          } else if (payload.mode === "plan") {
            prompt = `Task: Create a realistic 7-day client acquisition action plan for an early-stage solo founder launching Novaflow Spend AI.
Target customer: ${payload.target}.
Focus region / market: ${payload.region || "India (online + local)"}.
Language rule: ${langNote}
Format:
- List Day 1 to Day 7.
- Each day: 1 clear goal and 2 concrete, realistic actions the founder can complete in 30–60 minutes without paid ads or spam bots.
- Be completely honest and practical.`;
          } else {
            const url = safeAppUrl(payload.appUrl);
            const historyText = (payload.history ?? [])
              .map((m) => `${m.role === "user" ? "User" : "Vision"}: ${m.text}`)
              .join("\n\n");
            prompt = `${historyText ? `Conversation history:\n${historyText}\n\n` : ""}User's message: ${payload.message}
(Optional context — live Novaflow Spend AI link if relevant: ${url}. Preferred fallback language if unclear: ${langNote})`;
          }

          const isChat = payload.mode === "chat";
          const useWebSearch = isChat && payload.webSearch !== false;

          const interaction = await ai.interactions.create({
            model: "gemini-helium",
            system_instruction: isChat ? CHAT_SYSTEM_INSTRUCTION : BASE_SYSTEM_INSTRUCTION,
            input: prompt,
            ...(isChat
              ? {
                  generation_config: { thinking_level: payload.thinkingLevel ?? "high" },
                  ...(useWebSearch ? { tools: [{ type: "google_search" as const }] } : {}),
                }
              : {}),
            store: false,
          });

          const text = interaction.output_text?.trim();
          if (!text) {
            return new Response(
              JSON.stringify({ error: "Vision returned an empty response. Please try again." }),
              { status: 502, headers: JSON_HEADERS },
            );
          }

          const sources = useWebSearch ? extractSources(interaction) : [];
          return new Response(JSON.stringify({ output: text, sources }), { headers: JSON_HEADERS });
        } catch (error: unknown) {
          return formatErrorResponse(error);
        }
      },
    },
  },
});
