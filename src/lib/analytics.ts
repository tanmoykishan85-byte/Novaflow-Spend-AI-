export interface VisitorStats {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  dailyVisits: Record<string, number>;
  recentEvents: Array<{
    id: string;
    timestamp: string;
    path: string;
    visitorId: string;
    device: string;
    browser: string;
    referrer: string;
  }>;
  leads?: Array<{
    name: string;
    company: string;
    phone: string;
    plan: string;
    currency: string;
    createdAt: string;
  }>;
  leadsCount?: number;
  aiSecurity?: {
    configured: boolean;
    maskedKey: string;
    storageMode: string;
    status: string;
  };
  lastUpdated: string;
}

const VISITOR_ID_KEY = "novaflow_vid";
const GA4_KEY = "novaflow_ga4_id";

export function getVisitorId(): string {
  if (typeof window === "undefined") return "server";
  let vid = localStorage.getItem(VISITOR_ID_KEY);
  if (!vid) {
    vid = "v_" + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    localStorage.setItem(VISITOR_ID_KEY, vid);
  }
  return vid;
}

export function getDeviceType(): string {
  if (typeof window === "undefined") return "Unknown";
  const ua = navigator.userAgent;
  if (/mobile/i.test(ua)) return "Mobile Phone";
  if (/ipad|tablet/i.test(ua)) return "Tablet";
  return "Desktop Computer";
}

export function getBrowserName(): string {
  if (typeof window === "undefined") return "Unknown";
  const ua = navigator.userAgent;
  if (/edg/i.test(ua)) return "Microsoft Edge";
  if (/chrome|crios/i.test(ua) && !/opr|opera/i.test(ua)) return "Google Chrome";
  if (/firefox|fxios/i.test(ua)) return "Mozilla Firefox";
  if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) return "Apple Safari";
  if (/opr|opera/i.test(ua)) return "Opera";
  return "Web Browser";
}

export function getSavedGA4Id(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(GA4_KEY) ?? "";
}

export function saveGA4Id(id: string) {
  if (typeof window === "undefined") return;
  const clean = id.trim();
  if (clean) {
    localStorage.setItem(GA4_KEY, clean);
    initGoogleAnalytics(clean);
  } else {
    localStorage.removeItem(GA4_KEY);
  }
}

export function initGoogleAnalytics(measurementId: string) {
  if (typeof window === "undefined" || !measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) {
    return;
  }

  // Check if already injected
  const existing = document.getElementById("ga4-script");
  if (existing) return;

  const script = document.createElement("script");
  script.id = "ga4-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  const initScript = document.createElement("script");
  initScript.id = "ga4-init";
  initScript.innerHTML = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${measurementId}', { page_path: window.location.pathname });
  `;
  document.head.appendChild(initScript);
}

let lastTrackedPath = "";
let lastTrackedTime = 0;

export async function trackVisit(pagePath: string): Promise<void> {
  if (typeof window === "undefined") return;

  const now = Date.now();
  // Debounce duplicate calls within 5 seconds for same path
  if (lastTrackedPath === pagePath && now - lastTrackedTime < 5000) {
    return;
  }
  lastTrackedPath = pagePath;
  lastTrackedTime = now;

  try {
    const payload = {
      visitorId: getVisitorId(),
      path: pagePath,
      referrer: document.referrer || "Direct / Link",
      device: getDeviceType(),
      browser: getBrowserName(),
    };

    await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Fail silently so user experience is never interrupted
  }
}

export async function fetchAnalytics(
  pin: string,
): Promise<VisitorStats | "unauthorized" | null> {
  try {
  const res = await fetch("/api/analytics", { headers: { "x-owner-pin": pin } });
  if (res.status === 401) return "unauthorized";
  if (!res.ok) return null;
    return (await res.json()) as VisitorStats;
  } catch {
    return null;
  }
}
