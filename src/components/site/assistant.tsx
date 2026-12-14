"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { answerQuestion } from "@/lib/assistant";
import { STATIC_EXPORT } from "@/lib/static-mode";

const OPEN_EVENT = "bbs:assistant:open";
const NEAR_BOTTOM = 56;

export function openAssistant(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function AssistantTrigger({
  label = "Ask BBS Assist",
  className = "btn btn-ghost h-10 px-4 text-[11px]",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={openAssistant} className={className} aria-label={label}>
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M8 1.5 9.7 6 14 7.6 9.7 9.2 8 13.7 6.3 9.2 2 7.6 6.3 6 8 1.5Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <span>{label}</span>
    </button>
  );
}

type LinkChip = { label: string; href: string };
type Message = {
  id: number;
  role: "bot" | "user";
  text: string;
  links?: LinkChip[];
  suggestions?: string[];
};

const WELCOME: Message = {
  id: 0,
  role: "bot",
  text:
    "I answer from this site: services, sample sheets, standards, the process and what to send with an enquiry. Ask a question, or pick one below.",
  suggestions: [
    "What services do you offer?",
    "Can I download a sample?",
    "What should I send to start?",
    "Which standards do you draw to?",
  ],
};

export function Assistant({ contact = {} }: { contact?: { email?: string; phone?: string } }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [retry, setRetry] = useState("");
  const [atLatest, setAtLatest] = useState(true);
  const [copied, setCopied] = useState<number | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const stick = useRef(true);
  const nextId = useRef(1);
  const copyTimer = useRef(0);

  const toLatest = useCallback((smooth = true) => {    const node = logRef.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ top: node.scrollHeight, behavior: smooth && !reduced ? "smooth" : "auto" });
    stick.current = true;
    setAtLatest(true);
  }, []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  // On phones the launcher waits until the reader is past the hero, so it never
  // covers the opening copy; the menu and footer carry the same entry.
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const onScroll = () => setRevealed(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.matchMedia("(pointer: fine)").matches
      ? window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 140)
      : 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Closing puts the keyboard back where it was: the control that opened the panel.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!wasOpen.current || open) {
      wasOpen.current = open;
      return;
    }
    wasOpen.current = false;
    const restore = () => {
      const opener = openerRef.current;
      const usable =
        opener && opener !== document.body && opener !== document.documentElement && opener.isConnected
          ? opener
          : null;
      const launcher = document.querySelector<HTMLElement>(".assist-launcher");
      const fallback =
        launcher && getComputedStyle(launcher).visibility !== "hidden" ? launcher : null;
      (usable ?? fallback)?.focus({ preventScroll: true });
    };
    const timer = window.setTimeout(restore, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  // The sheet covers the phone screen, so the page behind it stays put while it is open.
  useEffect(() => {
    if (!open) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const lenis = window.__lenis;
    lenis?.stop();
    document.documentElement.classList.add("assist-locked");
    return () => {
      lenis?.start();
      document.documentElement.classList.remove("assist-locked");
    };
  }, [open]);

  useEffect(() => {
    if (!open || !stick.current) return;
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, sending, failure, open]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const ask = useCallback(
    async (question: string, retrying = false) => {
      const text = question.trim();
      if (!text || sending) return;
      setFailure(null);
      setRetry(text);
      setInput("");
      stick.current = true;
      setAtLatest(true);
      if (!retrying) {
        setMessages((current) => [
          ...current.slice(-18),
          { id: nextId.current++, role: "user", text },
        ]);
      }
      setSending(true);

      if (STATIC_EXPORT) {
        // No server in the static copy: the same matcher runs in the browser.
        const reply = answerQuestion(text, contact);
        setMessages((current) => [
          ...current,
          {
            id: nextId.current++,
            role: "bot",
            text: reply.answer,
            links: reply.links,
            suggestions: reply.suggestions,
          },
        ]);
        setSending(false);
        return;
      }

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12_000);
      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: text }),
          signal: controller.signal,
        });
        const payload: {
          answer?: string;
          links?: LinkChip[];
          suggestions?: string[];
          error?: string;
        } = await response.json().catch(() => ({}));
        if (!response.ok || !payload.answer) {
          throw new Error(payload.error || "The assistant did not answer.");
        }
        setMessages((current) => [
          ...current,
          {
            id: nextId.current++,
            role: "bot",
            text: payload.answer ?? "",
            links: payload.links,
            suggestions: payload.suggestions,
          },
        ]);
      } catch (error) {
        setFailure(
          error instanceof Error && error.name === "AbortError"
            ? "The answer took too long. Try again, or send the question through the form."
            : "The assistant could not answer just now. Try again, or send the question through the form."
        );
      } finally {
        window.clearTimeout(timeout);
        setSending(false);
      }
    },
    [sending, contact]
  );

  const reset = useCallback(() => {
    setMessages([WELCOME]);
    setFailure(null);
    setRetry("");
    setInput("");
    stick.current = true;
    setAtLatest(true);
    if (logRef.current) logRef.current.scrollTop = 0;
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const copy = useCallback(async (message: Message) => {
    const write = async () => {
      try {
        await navigator.clipboard.writeText(message.text);
        return true;
      } catch {
        const area = document.createElement("textarea");
        area.value = message.text;
        area.setAttribute("readonly", "");
        area.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0";
        document.body.appendChild(area);
        area.select();
        const done = document.execCommand("copy");
        area.remove();
        return done;
      }
    };
    if (!(await write())) return;
    setCopied(message.id);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
  }, []);

  const suggestions =
    [...messages].reverse().find((message) => message.role === "bot" && message.suggestions)?.suggestions ??
    WELCOME.suggestions ??
    [];

  if (!open) {
    return (
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        className="assist-launcher"
        data-revealed={revealed ? "true" : "false"}
        aria-label="Open BBS Assist"
      >
        <span className="assist-launcher-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 1.5 9.7 6 14 7.6 9.7 9.2 8 13.7 6.3 9.2 2 7.6 6.3 6 8 1.5Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="assist-launcher-label">Ask BBS</span>
        <span className="assist-launcher-dot" aria-hidden="true" />
      </button>
    );
  }

  const canReset = messages.length > 1 || Boolean(failure);

  return (
    <>
      <div className="assist-scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div
        role="dialog"
        aria-label="BBS Assist"
        aria-modal="false"
        className="assist-panel"
        data-lenis-prevent
      >
        <div className="assist-grip" aria-hidden="true" />

        <header className="assist-head">
          <div className="assist-head-id">
            <span className="assist-mark" aria-hidden="true">
              BBS
            </span>
            <div className="min-w-0">
              <p className="assist-title">BBS Assist</p>
              <p className="assist-sub">
                <span className="assist-live" aria-hidden="true" />
                Site answers · no account
              </p>
            </div>
          </div>
          <div className="assist-head-actions">
            <button
              type="button"
              onClick={reset}
              className="assist-ghost"
              disabled={!canReset}
              aria-label="Start a new question"
            >
              New
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="assist-close"
              aria-label="Close BBS Assist"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="m2 2 8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </button>
          </div>
        </header>

        <div className="assist-log-wrap">
          <div
            ref={logRef}
            className="assist-log"
            aria-live="polite"
            aria-atomic="false"
            aria-busy={sending}
            data-lenis-prevent
            onScroll={() => {
              const node = logRef.current;
              if (!node) return;
              const gap = node.scrollHeight - node.scrollTop - node.clientHeight;
              const near = gap < NEAR_BOTTOM;
              stick.current = near;
              setAtLatest(near);
            }}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`assist-msg ${message.role === "user" ? "is-user" : "is-bot"}`}
              >
                <p className="whitespace-pre-line">{message.text}</p>
                {message.links?.length ? (
                  <div className="assist-links">
                    {message.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="assist-link"
                        onClick={() => setOpen(false)}
                      >
                        {link.label} <span aria-hidden>→</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
                {message.role === "bot" && message.id !== 0 ? (
                  <div className="assist-msg-actions">
                    <button
                      type="button"
                      className="assist-copy"
                      onClick={() => void copy(message)}
                      aria-label={copied === message.id ? "Answer copied" : "Copy answer"}
                    >
                      {copied === message.id ? "Copied" : "Copy"}
                    </button>
                  </div>
                ) : null}
              </div>
            ))}

            {sending ? (
              <div className="assist-msg is-bot assist-typing" role="status" aria-label="Writing an answer">
                <span />
                <span />
                <span />
                <em>Reading the site</em>
              </div>
            ) : null}

            {failure ? (
              <div className="assist-error" role="alert">
                <p>{failure}</p>
                <div className="assist-error-actions">
                  <button type="button" onClick={() => ask(retry, true)} className="assist-retry">
                    Try again
                  </button>
                  <Link href="/contact#quote" className="assist-link" onClick={() => setOpen(false)}>
                    Use the form <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            ) : null}

            {!sending && !failure && suggestions.length ? (
              <div className="assist-suggest" aria-label="Suggested questions">
                {suggestions.slice(0, 4).map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => ask(suggestion)}
                    className="assist-chip"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {!atLatest ? (
            <button type="button" className="assist-jump" onClick={() => toLatest()}>
              Latest answer
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </button>
          ) : null}
        </div>

        <form
          className="assist-form"
          onSubmit={(event) => {
            event.preventDefault();
            void ask(input);
          }}
        >
          <label htmlFor="assist-input" className="sr-only">
            Ask BBS Assist a question
          </label>
          <textarea
            id="assist-input"
            ref={inputRef}
            rows={1}
            maxLength={500}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void ask(input);
              }
            }}
            placeholder="Ask about services, samples or sending a set…"
            className="assist-input"
            disabled={sending}
          />
          <button
            type="submit"
            className="assist-send"
            disabled={sending || !input.trim()}
            aria-label="Send question"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </form>

        <p className="assist-foot">
          <span>
            Answers are automated from published content. For a scope,{" "}
            <Link
              href="/contact#quote"
              onClick={() => setOpen(false)}
              className="assist-foot-link"
            >
              a person replies on the form
            </Link>
            .
          </span>
          <span className="assist-hint">Enter sends · Shift + Enter starts a line</span>
        </p>
      </div>
    </>
  );
}
