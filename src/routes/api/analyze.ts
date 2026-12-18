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
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const apiKey = process.env["GEMINI_API_KEY"];
          if (!apiKey) {
            return new Response(
              JSON.stringify({ error: "GEMINI_API_KEY is not configured on the server." }),
              { status: 500, headers: JSON_HEADERS },
            );
          }

          const body = (await request.json()) as AnalyzeRequestBody;
          const { dataText, pdfBase64, mimeType, question, currency, historySummary, contextData } =
            body;

          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
          });

          const activeCurrency = currency || "INR ₹";

          // Mode 1: Conversational AI Finance Assistant Chat
          if (question) {
            const context =
              historySummary ||
              (contextData ? JSON.stringify(contextData) : "General SME business ledger");
            const chatPrompt = `You are Vexora AI, an expert Global Chartered Accountant (CA/CPA) and Spend Intelligence Auditor.
Active Currency: ${activeCurrency}.
Context from uploaded financial data: ${context}.
User Question: ${question}
Answer concisely in plain English with actionable numbers and savings advice.`;

            const interaction = await ai.interactions.create({
              model: "gemini-4-hydrogen",
              input: chatPrompt,
              store: false,
            });

            return new Response(JSON.stringify({ reply: interaction.output_text ?? "" }), {
              headers: JSON_HEADERS,
            });
          }

          // Mode 2: Full Financial File Audit (Excel/CSV text OR Base64 PDF)
          const auditInstruction = `You are Vexora AI — Global AI Profit & Spend Intelligence Auditor.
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
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : "AI Audit Failed. Check GEMINI_API_KEY.";
          return new Response(JSON.stringify({ error: message }), {
            status: 500,
            headers: JSON_HEADERS,
          });
        }
      },
    },
  },
});
