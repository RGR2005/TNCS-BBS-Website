"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * The public side of visit recording. One random id per browser, one per tab
 * session that resets after half an hour of quiet, and a small JSON body posted
 * to /api/track. It never reads what the visitor typed — only the page path and
 * the coarse facts the browser reports about itself.
 */

const SKIP = /^\/(admin|api|_next)(\/|$)/;
const SESSION_IDLE_MS = 30 * 60e3;
const BEAT_MS = 20e3;

function randomId(): string {
  const c = globalThis.crypto;
  if (c && "randomUUID" in c) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function visitorId(): string {
  try {
    const stored = localStorage.getItem("bbs.vid");
    if (stored) return stored;
    const fresh = randomId();
    localStorage.setItem("bbs.vid", fresh);
    return fresh;
  } catch {
    return randomId();
  }
}

function sessionId(): string {
  try {
    const stored = sessionStorage.getItem("bbs.sid");
    const at = Number(sessionStorage.getItem("bbs.sid_at") || 0);
    if (stored && Date.now() - at < SESSION_IDLE_MS) {
      sessionStorage.setItem("bbs.sid_at", String(Date.now()));
      return stored;
    }
    const fresh = randomId();
    sessionStorage.setItem("bbs.sid", fresh);
    sessionStorage.setItem("bbs.sid_at", String(Date.now()));
    return fresh;
  } catch {
    return randomId();
  }
}

type Payload = {
  event: "view" | "beat" | "exit";
  sid: string;
  vid: string;
  path: string;
  title: string;
  ref: string;
  screen: string;
  language: string;
  timezone: string;
  seconds: number;
  total: number;
  scroll: number;
  utm: string;
};

function post(payload: Payload, beacon = false): void {
  const body = JSON.stringify(payload);
  try {
    if (beacon && navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {
    /* fall through to fetch */
  }
  void fetch("/api/track", {
    method: "POST",
    body,
    keepalive: true,
    headers: { "content-type": "application/json" },
  }).catch(() => undefined);
}

export function VisitTracker() {
  const pathname = usePathname();
  const sessionMs = useRef(0);

  useEffect(() => {
    if (!pathname || SKIP.test(pathname)) return;

    const vid = visitorId();
    const sid = sessionId();

    let pageMs = 0;
    let mark = Date.now();
    let maxScroll = 0;
    let sent = false;

    const accumulate = () => {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        const delta = now - mark;
        pageMs += delta;
        sessionMs.current += delta;
      }
      mark = now;
    };

    const seconds = () => Math.round(pageMs / 1000);
    const total = () => Math.round(sessionMs.current / 1000);

    const base = () => ({
      sid,
      vid,
      path: pathname,
      title: document.title || pathname,
      ref: document.referrer || "",
      screen: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language || "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
      utm: location.search.slice(0, 300),
    });

    const send = (event: Payload["event"], beacon = false) => {
      accumulate();
      post({ ...base(), event, seconds: seconds(), total: total(), scroll: maxScroll }, beacon);
    };

    const readScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
      maxScroll = Math.max(maxScroll, Math.min(100, Math.max(0, pct)));
    };

    const finish = (beacon: boolean) => {
      if (sent) return;
      sent = true;
      send("exit", beacon);
    };

    const onHidden = () => {
      accumulate();
      if (document.visibilityState === "hidden") {
        readScroll();
        finish(true);
      }
    };

    const onScroll = () => readScroll();
    const onPageHide = () => {
      readScroll();
      finish(true);
    };

    readScroll();
    send("view");

    const beat = window.setInterval(() => {
      if (sent || document.visibilityState !== "visible") return;
      readScroll();
      send("beat");
    }, BEAT_MS);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onHidden);

    return () => {
      window.clearInterval(beat);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onHidden);
      readScroll();
      finish(true);
    };
  }, [pathname, sessionMs]);

  return null;
}
