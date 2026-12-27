import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSavedGA4Id, initGoogleAnalytics, trackVisit } from "@/lib/analytics";

export function VisitorTracker() {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;

  useEffect(() => {
    // Initialize Google Analytics if configured by user
    const ga4 = getSavedGA4Id();
    if (ga4) {
      initGoogleAnalytics(ga4);
    }
  }, []);

  useEffect(() => {
    // Record pageview on initial load and route changes
    trackVisit(pathname);
  }, [pathname]);

  return null;
}
