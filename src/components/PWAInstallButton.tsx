import React, { useState } from "react";
import { PlayStoreAppModal } from "./PlayStoreAppModal";
import { Smartphone, Download } from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";

export const PWAInstallButton: React.FC = () => {
  const [showModal, setShowModal] = useState(false);
  const { isInstalled } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        aria-label="Get App / Play Store"
        className="flex shrink-0 items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-2 text-xs font-semibold text-primary shadow-sm transition hover:bg-primary hover:text-primary-foreground sm:px-3.5 sm:py-2"
        title="Turn into Play Store App or Install PWA"
      >
        <Smartphone className="h-4 w-4" />
        <span className="hidden sm:inline">Get App / Play Store</span>
      </button>

      {showModal && <PlayStoreAppModal onClose={() => setShowModal(false)} />}
    </>
  );
};
