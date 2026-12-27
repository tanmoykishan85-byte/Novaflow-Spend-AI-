import { GoogleGenAI } from "@google/genai";
import { createFileRoute } from "@tanstack/react-router";

interface AnalyzeRequestBody {
  dataText?: string;
  pdfBase64?: string;
  mimeType?: string;
  question?: string;
  currency?: string;
  historySummary?: string;
  contextData?: unknown;
  history?: Array<{ role: "user" | "ai" | "assistant"; text: string }>;
}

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

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store, max-age=0",
};

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const apiKey = process.env["GEMINI_API_KEY"];
          if (!apiKey) {
            return new Response(
              JSON.stringify({
                error:
                  "AI assistant is not configured on the server yet. Please check Settings > Secrets.",
              }),
              { status: 503, headers: JSON_HEADERS },
            );
          }

          const body = (await request.json()) as AnalyzeRequestBody;
          const {
            dataText,
            pdfBase64,
            mimeType,
            question,
            currency,
            historySummary,
            contextData,
            history,
          } = body;

          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
          });

          const activeCurrency = currency || "INR ₹";

          // Mode 1: Full Gemini-level Conversational AI Assistant (ledger Q&A + general knowledge + live web search)
          if (question && typeof question === "string") {
            const trimmedQuestion = question.trim().slice(0, 4000);
            if (!trimmedQuestion) {
              return new Response(JSON.stringify({ error: "Please enter a question." }), {
                status: 400,
                headers: JSON_HEADERS,
              });
            }

            const context =
              historySummary ||
              (contextData ? JSON.stringify(contextData) : "No ledger data provided");
            const recentHistory = Array.isArray(history)
              ? history
                  .slice(-12)
                  .map(
                    (m) =>
                      `${m.role === "user" ? "User" : "Assistant"}: ${String(m.text ?? "").slice(0, 1500)}`,
                  )
                  .join("\n\n")
              : "";

            const systemInstruction = `You are Novaflow Spend AI, a full-capability AI assistant powered by Gemini.
You excel as an expert Global Chartered Accountant (CA/CPA) and Spend Intelligence Auditor — AND you can also answer ANY general question the user asks: business strategy, GST/tax rules, math, coding, writing, translation, research, or latest real-time news (via Google Search grounding).
Rules:
- When the question is about the user's ledger, spend, vendors, alerts, runway, or savings, cite the exact numbers from the provided financial context.
- For any other question, answer thoroughly, accurately, and directly like a top-tier AI assistant.
- Match the user's language naturally (English, Hindi, or Hinglish).
- Never invent fake numbers or claim external actions you didn't perform.`;

            const chatPrompt = `Active Currency: ${activeCurrency}.
Financial context currently loaded in dashboard:
${context}

${recentHistory ? `Recent conversation:\n${recentHistory}\n\n` : ""}User Question: ${trimmedQuestion}`;

            const interaction = await ai.interactions.create({
              model: "gemini-helium",
              system_instruction: systemInstruction,
              input: chatPrompt,
              tools: [{ type: "google_search" }],
              generation_config: { thinking_level: "high" },
              store: false,
            });

            const reply = interaction.output_text?.trim() ?? "";
            const sources = extractSources(interaction);

            return new Response(JSON.stringify({ reply, sources }), {
              headers: JSON_HEADERS,
            });
          }

          // Mode 2: Full Financial File Audit (Excel/CSV text OR Base64 PDF)
          const auditInstruction = `You are Novaflow Spend AI — Global AI Profit & Spend Intelligence Auditor.
Analyze the provided financial ledger, invoice, or bank statement in ${activeCurrency}.
Return ONLY valid raw JSON (no markdown backticks) with this exact schema:
{
  "totalSpend": number,
  "leaksDetected": number,
  "potentialSavings": number,
  "cashRunwayMonths": number,
  "riskScore": number,
  "summary": "2-sentence executive summary",
  "categories": [{"name": "string", "spend": number, "leak": number}],
  "leaks": [{"title": "string", "type": "Duplicate Bill | Tax/GST Penalty | Price Hike | Zombie SaaS | Bank Fee", "amount": number, "vendor": "string", "action": "string", "negotiationScript": "string"}],
  "recommendations": [{"priority": "High | Medium", "action": "string", "estimatedSavings": number}]
}`;

          if (pdfBase64) {
            const interaction = await ai.interactions.create({
              model: "gemini-4-hydrogen",
              system_instruction: auditInstruction,
              input: [
                {
                  type: "document",
                  data: pdfBase64,
                  mime_type: mimeType || "application/pdf",
                },
                {
                  type: "text",
                  text: "Audit this financial document and return the requested JSON.",
                },
              ],
              response_format: { type: "text", mime_type: "application/json" },
              store: false,
            });

            return new Response(interaction.output_text ?? "{}", { headers: JSON_HEADERS });
          }

          if (dataText) {
            const interaction = await ai.interactions.create({
              model: "gemini-4-hydrogen",
              system_instruction: auditInstruction,
              input: `Financial Data Rows:\n${dataText}`,
              response_format: { type: "text", mime_type: "application/json" },
              store: false,
            });

            return new Response(interaction.output_text ?? "{}", { headers: JSON_HEADERS });
          }

          return new Response(JSON.stringify({ error: "No file data provided" }), {
            status: 400,
            headers: JSON_HEADERS,
          });
        } catch (err: unknown) {
          const lower = (err instanceof Error ? err.message : "").toLowerCase();
          if (
            lower.includes("429") ||
            lower.includes("resource_exhausted") ||
            lower.includes("quota")
          ) {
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
              error: "AI intelligence audit encountered a temporary issue. Please try again.",
            }),
            {
              status: 500,
              headers: JSON_HEADERS,
            },
          );
        }
      },
    },
  },
});
