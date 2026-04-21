"use client";

import { useEffect } from "react";

const STORAGE_KEY = "vibac_next_css_recovery_v1";

/**
 * If Next CSS chunks 404 (stale .next / two dev servers), the page renders with
 * default Times New Roman. One hard reload often fixes it — do that once automatically.
 */
export function StyleRecovery() {
  useEffect(() => {
    // Auto-reload can look like a “stuck” or blank site if storage/session behaves oddly; keep this dev-only.
    if (process.env.NODE_ENV === "production") return;

    const done = sessionStorage.getItem(STORAGE_KEY);
    if (done) return;

    const timer = window.setTimeout(() => {
      const links = Array.from(
        document.querySelectorAll('link[rel="stylesheet"][href*="/_next/static/css/"]')
      ) as HTMLLinkElement[];

      if (links.length === 0) return;

      const allFailed = links.every((el) => el.sheet === null);
      if (!allFailed) return;

      sessionStorage.setItem(STORAGE_KEY, "1");
      window.location.reload();
    }, 1800);

    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
