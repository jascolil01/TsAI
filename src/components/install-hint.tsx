"use client";

import { useState, useSyncExternalStore } from "react";

const DISMISSED_KEY = "tsai-install-hint-dismissed";

const noopSubscribe = () => () => {};

/** True on an iPad/iPhone browser tab where the app isn't installed yet. */
function shouldOffer(): boolean {
  try {
    if (window.localStorage.getItem(DISMISSED_KEY)) return false;
  } catch {
    // Storage blocked (private mode): just show the hint.
  }
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support gives it away.
  const isAppleMobile =
    /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const installed =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isAppleMobile && !installed;
}

export function InstallHint() {
  const eligible = useSyncExternalStore(noopSubscribe, shouldOffer, () => false);
  const [dismissed, setDismissed] = useState(false);
  if (!eligible || dismissed) return null;

  return (
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-line bg-surface p-4 print:hidden">
      <div className="flex-1 text-sm">
        <p className="font-medium">Install TsAI on this device</p>
        <p className="mt-1 text-muted">
          In Safari, tap the <strong>Share</strong> button (the square with an arrow), then{" "}
          <strong>Add to Home Screen</strong>. TsAI then opens full-screen like a regular app.
        </p>
      </div>
      <button
        type="button"
        className="min-h-11 rounded-lg px-3 text-sm text-muted hover:bg-subtle hover:text-fg"
        onClick={() => {
          try {
            window.localStorage.setItem(DISMISSED_KEY, "1");
          } catch {
            // Ignore: it just shows again next visit.
          }
          setDismissed(true);
        }}
      >
        Dismiss
      </button>
    </div>
  );
}
