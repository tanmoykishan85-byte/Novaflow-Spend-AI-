import React, { useState } from "react";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import {
  Smartphone,
  Download,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  X,
  Terminal,
  Globe,
} from "lucide-react";

interface PlayStoreAppModalProps {
  onClose: () => void;
}

export const PlayStoreAppModal: React.FC<PlayStoreAppModalProps> = ({ onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"pwa" | "playstore">("pwa");

  const manifestJson = JSON.stringify(
    {
      id: "/",
      name: "Novaflow Spend AI — Global Enterprise Intelligence",
      short_name: "Novaflow",
      description: "AI-powered financial audit platform for global enterprises.",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#0f172a",
      theme_color: "#0f172a",
      icons: [
        { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        {
          src: "/pwa-maskable-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    null,
    2,
  );

  const handleCopyManifest = () => {
    navigator.clipboard.writeText(manifestJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-2xl md:p-8 text-foreground max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/20 text-primary">
            <Smartphone className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold md:text-2xl">
              Turn Novaflow Spend AI into a Mobile App
            </h2>
            <p className="text-sm text-muted-foreground">
              Install instantly on your device or package for the Google Play Store.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex rounded-xl bg-secondary p-1">
          <button
            onClick={() => setActiveTab("pwa")}
            className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
              activeTab === "pwa"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            ⚡ Instant Mobile Install (PWA)
          </button>
          <button
            onClick={() => setActiveTab("playstore")}
            className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
              activeTab === "playstore"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            🤖 Google Play Store (.aab / APK)
          </button>
        </div>

        {activeTab === "pwa" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-2xl border border-border bg-background/60 p-5">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> What is a Progressive Web App?
              </h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Your AI app runs in standalone mode with its own app icon on your home screen or
                dock, full offline caching, fast loading, and native push capability — without
                needing app store downloads!
              </p>
            </div>

            {isInstalled ? (
              <div className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-emerald-500">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <div>
                  <div className="font-semibold">App is already installed!</div>
                  <div className="text-xs text-muted-foreground">
                    Novaflow Spend AI is running in standalone mobile mode on this device.
                  </div>
                </div>
              </div>
            ) : isInstallable ? (
              <div className="text-center py-4">
                <button
                  onClick={install}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary px-8 py-4 font-bold text-primary-foreground shadow-lg hover:bg-primary-glow transition transform hover:-translate-y-0.5"
                >
                  <Download className="h-5 w-5" /> Install Novaflow Spend AI App Now
                </button>
                <p className="mt-3 text-xs text-muted-foreground">
                  Adds an app icon to your phone or desktop instantly.
                </p>
              </div>
            ) : isIOS ? (
              <div className="rounded-2xl border border-primary/30 bg-accent/30 p-5 space-y-3">
                <div className="font-semibold text-sm">
                  How to install on iPhone / iPad (Safari):
                </div>
                <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-2">
                  <li>
                    Tap the <strong>Share</strong> button in the Safari browser toolbar at the
                    bottom.
                  </li>
                  <li>
                    Scroll down the share sheet and tap <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong>Add</strong> in the top right corner. Novaflow Spend AI will appear
                    right on your home screen!
                  </li>
                </ol>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-background/60 p-5 space-y-3">
                <div className="font-semibold text-sm">
                  How to install on Desktop / Android Chrome:
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Click the <strong>Install</strong> icon in your browser's address bar (right side
                  of the URL bar) or open the browser menu (`⋮`) and select{" "}
                  <strong>"Install Novaflow Spend AI..."</strong> or{" "}
                  <strong>"Add to Home Screen"</strong>.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "playstore" && (
          <div className="mt-6 space-y-5">
            <div className="rounded-2xl border border-border bg-background/60 p-5">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" /> Publish on Google Play Store
              </h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Google allows fully compliant PWAs to be packaged into Android App Bundles (.aab)
                using <strong>Trusted Web Activities (TWA)</strong> via Bubblewrap or PWABuilder.
              </p>
            </div>

            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="font-semibold text-foreground">
                Step-by-Step Play Store Publication Guide:
              </div>
              <div className="grid gap-3">
                <div className="flex gap-3 rounded-xl border border-border p-3.5 bg-background/40">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    1
                  </span>
                  <div>
                    <span className="font-medium text-foreground">Deploy Live URL:</span> Your web
                    app is live and accessible via HTTPS (already hosted on our secure cloud
                    runner).
                  </div>
                </div>
                <div className="flex gap-3 rounded-xl border border-border p-3.5 bg-background/40">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    2
                  </span>
                  <div>
                    <span className="font-medium text-foreground">
                      Use PWABuilder Android Generator:
                    </span>{" "}
                    Go to{" "}
                    <a
                      href="https://www.pwabuilder.com"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline inline-flex items-center gap-1"
                    >
                      pwabuilder.com <ExternalLink className="h-3 w-3" />
                    </a>
                    , paste your deployed web app URL, and click <strong>"Generate"</strong> under
                    Android.
                  </div>
                </div>
                <div className="flex gap-3 rounded-xl border border-border p-3.5 bg-background/40">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    3
                  </span>
                  <div>
                    <span className="font-medium text-foreground">
                      Download .aab Bundle & Sign:
                    </span>{" "}
                    PWABuilder generates the signed Android App Bundle (`.aab`) ready for upload to
                    the Google Play Console.
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <Terminal className="h-3.5 w-3.5" /> Web App Manifest (`manifest.json`)
                </span>
                <button
                  onClick={handleCopyManifest}
                  className="rounded-lg bg-secondary px-3 py-1 text-xs font-medium text-foreground hover:bg-primary hover:text-primary-foreground transition"
                >
                  {copied ? "Copied!" : "Copy Manifest"}
                </button>
              </div>
              <pre className="max-h-40 overflow-auto rounded-lg bg-secondary/50 p-3 text-xs font-mono text-muted-foreground">
                {manifestJson}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-secondary px-6 py-2.5 font-semibold text-foreground hover:bg-secondary/80 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
