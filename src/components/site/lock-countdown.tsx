"use client";

import { useEffect, useState } from "react";

/**
 * "Back in 1 h 40 m" for a hold with an auto-restore time. It renders nothing
 * until mounted so the server HTML and the first client render agree, then
 * ticks once a minute — a second-by-second clock on a notice page is noise.
 */
export function LockCountdown({ until }: { until: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = Date.parse(until);
    if (!Number.isFinite(target)) return;
    const tick = () => setLeft(target - Date.now());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, [until]);

  if (left === null || left <= 0) return null;

  const minutes = Math.ceil(left / 60_000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const label =
    hours >= 1 ? `${hours} h${rest ? ` ${rest} m` : ""}` : `${minutes} min`;

  return (
    <p className="mb-6 inline-flex items-center gap-2 border border-line px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
      <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
      Back in {label}
    </p>
  );
}
