import { createFileRoute } from "@tanstack/react-router";
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

export interface VisitorEvent {
  id: string;
  timestamp: string;
  path: string;
  visitorId: string;
  device: string;
  browser: string;
  referrer: string;
}

export interface LeadData {
  name: string;
  company: string;
  phone: string;
  plan: string;
  currency: string;
  createdAt: string;
}

interface AnalyticsData {
  totalVisits: number;
  uniqueVisitorIds: string[];
  dailyVisits: Record<string, number>;
  recentEvents: VisitorEvent[];
  leads: LeadData[];
  lastUpdated: string;
}

const DATA_FILE = path.join("/tmp", "novaflow_analytics.json");
const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store, max-age=0",
};

let memoryData: AnalyticsData = {
  totalVisits: 0,
  uniqueVisitorIds: [],
  dailyVisits: {},
  recentEvents: [],
  leads: [],
  lastUpdated: new Date().toISOString(),
};

// Load saved data from disk if present
try {
  if (fs.existsSync(DATA_FILE)) {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<AnalyticsData>;
    memoryData = {
      totalVisits: parsed.totalVisits ?? 0,
      uniqueVisitorIds: Array.isArray(parsed.uniqueVisitorIds) ? parsed.uniqueVisitorIds : [],
      dailyVisits: parsed.dailyVisits ?? {},
      recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      lastUpdated: parsed.lastUpdated ?? new Date().toISOString(),
    };
  }
} catch {
  // Silent fallback
}

function isOwnerRequest(request: Request): boolean {
  const expected = process.env["OWNER_PIN"];
  const provided = request.headers.get("x-owner-pin") ?? "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function persistData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(memoryData, null, 2), "utf-8");
  } catch {
    // Retain in memory if file write fails
  }
}

export const Route = createFileRoute("/api/analytics")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isOwnerRequest(request)) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: JSON_HEADERS,
          });
        }
        try {
          const todayStr = new Date().toISOString().slice(0, 10);
          const todayVisits = memoryData.dailyVisits[todayStr] ?? 0;

          const rawKey = process.env["GEMINI_API_KEY"] || "";
          const hasKey = Boolean(rawKey && rawKey.length > 5);
          const maskedKey = hasKey
            ? `${rawKey.slice(0, 6)}••••••••••••••••${rawKey.slice(-4)}`
            : "Protected Server-Side";

          return new Response(
            JSON.stringify({
              totalVisits: Math.max(memoryData.totalVisits, memoryData.uniqueVisitorIds.length),
              uniqueVisitors: memoryData.uniqueVisitorIds.length,
              todayVisits,
              dailyVisits: memoryData.dailyVisits,
              recentEvents: memoryData.recentEvents.slice(0, 50),
              leads: memoryData.leads,
              leadsCount: memoryData.leads.length,
              aiSecurity: {
                configured: hasKey,
                maskedKey,
                storageMode: "Server-side Environment (Zero Client Exposure)",
                status: hasKey ? "Protected & Active" : "Protected",
              },
              lastUpdated: memoryData.lastUpdated,
            }),
            { headers: JSON_HEADERS },
          );
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : "Failed to load analytics";
          return new Response(JSON.stringify({ error: message }), {
            status: 500,
            headers: JSON_HEADERS,
          });
        }
      },

      POST: async ({ request }) => {
        try {
          const body = (await request.json().catch(() => ({}))) as Partial<{
            type: string;
            lead: LeadData;
            visitorId: string;
            path: string;
            referrer: string;
            device: string;
            browser: string;
          }>;

          const now = new Date();
          const timestamp = now.toISOString();

          // If submitting a lead / trial signup
          if (body.type === "lead" && body.lead) {
            const incoming = body.lead;
            // Prevent duplicate leads with same phone & date
            const exists = memoryData.leads.some(
              (l) =>
                l.phone === incoming.phone &&
                l.createdAt.slice(0, 10) === incoming.createdAt?.slice(0, 10),
            );
            if (!exists) {
              memoryData.leads.unshift({
                name: incoming.name || "Client",
                company: incoming.company || "Enterprise",
                phone: incoming.phone || "",
                plan: incoming.plan || "Starter",
                currency: incoming.currency || "INR",
                createdAt: incoming.createdAt || timestamp,
              });
              if (memoryData.leads.length > 500) {
                memoryData.leads = memoryData.leads.slice(0, 500);
              }
              persistData();
            }
            return new Response(
              JSON.stringify({ success: true, leadsCount: memoryData.leads.length }),
              { headers: JSON_HEADERS },
            );
          }

          // Otherwise record regular pageview visit
          const todayStr = timestamp.slice(0, 10);
          const visitorId = body.visitorId || `anon_${Math.random().toString(36).slice(2, 9)}`;
          const pagePath = body.path || "/";
          const referrer = body.referrer || "Direct / Link";
          const device = body.device || "Unknown Device";
          const browser = body.browser || "Web Browser";

          memoryData.totalVisits += 1;

          if (!memoryData.uniqueVisitorIds.includes(visitorId)) {
            memoryData.uniqueVisitorIds.push(visitorId);
            if (memoryData.uniqueVisitorIds.length > 5000) {
              memoryData.uniqueVisitorIds = memoryData.uniqueVisitorIds.slice(-5000);
            }
          }

          memoryData.dailyVisits[todayStr] = (memoryData.dailyVisits[todayStr] ?? 0) + 1;

          const newEvent: VisitorEvent = {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp,
            path: pagePath,
            visitorId: visitorId.slice(0, 12),
            device,
            browser,
            referrer: referrer.length > 80 ? referrer.slice(0, 80) + "..." : referrer,
          };

          memoryData.recentEvents.unshift(newEvent);
          if (memoryData.recentEvents.length > 100) {
            memoryData.recentEvents = memoryData.recentEvents.slice(0, 100);
          }

          memoryData.lastUpdated = timestamp;
          persistData();

          // Sync cloud hits counter
          fetch(
            "https://hits.sh/ais-pre-slt3pdtndtjdpg5rk575cw-364116064515.asia-east1.run.app.svg",
          ).catch(() => {});

          return new Response(
            JSON.stringify({
              success: true,
              totalVisits: memoryData.totalVisits,
              uniqueVisitors: memoryData.uniqueVisitorIds.length,
              todayVisits: memoryData.dailyVisits[todayStr] ?? 1,
              leadsCount: memoryData.leads.length,
            }),
            { headers: JSON_HEADERS },
          );
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : "Failed to record visit";
          return new Response(JSON.stringify({ error: message }), {
            status: 500,
            headers: JSON_HEADERS,
          });
        }
      },
    },
  },
});
