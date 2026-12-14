"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Keeps the Visitors screen honest about being live: refreshes the server data
 * every 30 seconds while the tab is visible, and shows when it last refreshed.
 */
export function VisitorsLive() {
  const router = useRouter();
  const [on, setOn] = useState(true);
  const [stamp, setStamp] = useState("just now");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      setTick((n) => n + 1);
      setStamp(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [on, router]);

  return (
    <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
      <button
        type="button"
        onClick={() => setOn((v) => !v)}
        aria-pressed={on}
        className="inline-flex items-center gap-2 rounded-sm border border-line px-2.5 py-1.5 tracking-[0.06em] text-ink transition-colors hover:border-[rgba(138,74,23,0.5)] hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
      >
        <span
          aria-hidden
          className={`inline-block h-2 w-2 rounded-full ${on ? "bg-accent" : "bg-muted"}`}
          style={on ? { boxShadow: "0 0 0 3px rgba(138,74,23,0.18)" } : undefined}
        />
        {on ? "Live" : "Paused"}
      </button>
      <span aria-live="polite">
        {on ? `Refreshes every 30 s · updated ${tick === 0 ? "just now" : stamp}` : "Auto-refresh paused"}
      </span>
      <button
        type="button"
        onClick={() => {
          router.refresh();
          setStamp(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
          setTick((n) => n + 1);
        }}
        className="rounded-sm border border-line px-2.5 py-1.5 text-ink transition-colors hover:border-[rgba(138,74,23,0.5)] hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
      >
        Refresh now
      </button>
    </div>
  );
}
