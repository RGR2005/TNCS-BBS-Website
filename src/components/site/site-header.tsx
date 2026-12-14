"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav, quoteHref } from "@/lib/site";
import { t, type Copy } from "@/lib/copy";
import type { BrandImages } from "@/lib/brand-shared";
import { ArrowRight, ChevronDown } from "./ui";
import { LogoLockup } from "./logo";
import { AssistantTrigger, openAssistant } from "./assistant";

/** "/services/rebar-shop-drawings" → "nav.services-rebar-shop-drawings" */
function navKey(href: string): string {
  const clean = href.replace(/#.*$/, "");
  return `nav.${clean === "/" ? "home" : clean.replace(/^\//, "").replace(/\//g, "-")}`;
}

export function SiteHeader({
  copy,
  brand,
  samples = false,
}: {
  copy?: Copy;
  brand?: BrandImages;
  samples?: boolean;
}) {
  const pathname = usePathname();
  const items = samples ? nav : nav.filter((item) => item.href !== "/samples");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const [tucked, setTucked] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const lastY = useRef(0);
  /* A mouse opens the menu on hover; the click that follows must not close it. */
  const hoverOpened = useRef<string | null>(null);

  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const y = window.scrollY;
      if (y < 320 || y < lastY.current - 4) setTucked(false);
      else if (y > lastY.current + 8) setTucked(true);
      lastY.current = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
        return;
      }
      if (open) {
        const btn = headerRef.current?.querySelector<HTMLButtonElement>(
          `[data-trigger="${open}"]`
        );
        setOpen(null);
        btn?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open, mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.__lenis?.stop();
    return () => {
      document.body.style.overflow = prev;
      window.__lenis?.start();
    };
  }, [mobileOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href.split("#")[0]);

  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), 140);
  };
  const cancelClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  };

  return (
    <header
      ref={headerRef}
      onFocusCapture={() => setTucked(false)}
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-300 ease-out ${
        tucked && !open && !mobileOpen ? "-translate-y-full" : "translate-y-0"
      } ${
        scrolled || open || mobileOpen
          ? "border-b border-line bg-bg/96"
          : "border-b border-transparent bg-gradient-to-b from-bg/80 to-transparent"
      }`}
    >
      <div
        ref={progressRef}
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-[var(--accent-deep)] via-[var(--accent)] to-[var(--accent-hot)]"
        style={{ transform: "scaleX(0)" }}
        aria-hidden
      />

      {/* Phone menu. Mounted only while open so nothing from it is in the page
          (or in the reading order) when it is closed. It sits before the desktop
          nav in the DOM so the visible menu is what a click lands on. */}
      {mobileOpen ? (
        <nav
          id="mobile-menu"
          aria-label="Main menu"
          className="absolute inset-x-0 top-full max-h-[calc(100svh-68px)] overflow-y-auto border-t border-line bg-bg lg:hidden"
        >
          <div className="shell py-6">
            {items.map((item) => (
              <div key={item.label} className="border-b border-line py-4">
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-label={t(copy, navKey(item.href), item.label).toUpperCase()}
                  className="flex min-h-11 items-center justify-between gap-4 text-[15px] font-medium uppercase tracking-[0.14em] text-ink"
                >
                  <span data-field={navKey(item.href)}>
                    {t(copy, navKey(item.href), item.label)}
                  </span>
                  <ArrowRight size={14} />
                </Link>
                {item.children && item.children.length > 0 ? (
                  <ul className="mt-3 space-y-1 pl-1">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-11 items-center gap-2 text-[13px] text-muted"
                        >
                          <span className="h-px w-3 bg-line-strong" aria-hidden />
                          <span data-field={navKey(child.href)}>
                            {t(copy, navKey(child.href), child.label)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
            <div className="mt-6 flex flex-col gap-3">
              <Link href={quoteHref} onClick={() => setMobileOpen(false)} className="btn btn-primary w-full">
                <span data-field="header.cta.mobile">
                  {t(copy, "header.cta.mobile", "Request a quote")}
                </span>
                <ArrowRight size={14} />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAssistant();
                }}
                className="btn btn-ghost w-full justify-between"
              >
                <span data-field="header.assist">
                  {t(copy, "header.assist", "Ask BBS Assist")}
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-faint">Site answers</span>
              </button>
            </div>
          </div>
        </nav>
      ) : null}
      <div className="shell flex h-[68px] items-center justify-between gap-6">
        <LogoLockup brand={brand} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {items.map((item, navIndex) => {
            const active = isActive(item.href);
            const children = item.children ?? [];
            const key = navKey(item.href);
            const label = t(copy, key, item.label);
            if (children.length === 0) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  data-field={key}
                  className={`flex h-11 items-center px-4 text-[12px] font-medium uppercase tracking-[0.16em] transition-colors ${
                    active ? "text-accent" : "text-ink-2 hover:text-accent"
                  }`}
                >
                  {label}
                </Link>
              );
            }
            const isOpen = open === item.label;
            return (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => {
                  hoverOpened.current = item.label;
                  cancelClose();
                  setOpen(item.label);
                }}
                onMouseLeave={scheduleClose}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(null);
                }}
              >
                <button
                  type="button"
                  data-trigger={item.label}
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  aria-controls={`menu-${item.label}`}
                  onClick={() => {
                    if (hoverOpened.current === item.label) {
                      hoverOpened.current = null;
                      setOpen(item.label);
                      return;
                    }
                    setOpen(isOpen ? null : item.label);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setOpen(item.label);
                      requestAnimationFrame(() => {
                        document
                          .querySelector<HTMLAnchorElement>(`#menu-${item.label} a`)
                          ?.focus();
                      });
                    }
                  }}
                  className={`flex h-11 items-center gap-1.5 px-4 text-[12px] font-medium uppercase tracking-[0.16em] transition-colors ${
                    isOpen || active ? "text-accent" : "text-ink-2 hover:text-accent"
                  }`}
                >
                  <span data-field={key}>{label}</span>
                  <span className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
                    <ChevronDown size={11} />
                  </span>
                </button>

                <div
                  id={`menu-${item.label}`}
                  className={`absolute top-full w-[min(420px,calc(100vw-32px))] origin-top border border-line bg-surface shadow-[var(--shadow-2)] transition-[opacity,transform,visibility] duration-200 ${navIndex >= 2 ? "right-0 origin-top-right" : "left-0"} ${
                    isOpen
                      ? "pointer-events-auto visible translate-y-0 opacity-100"
                      : "pointer-events-none invisible -translate-y-1 opacity-0"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-line px-5 py-3">
                    <span className="t-label text-faint">
                      {String(children.length).padStart(2, "0")}{" "}
                      <span data-field="header.scopes">
                        {t(copy, "header.scopes", "SERVICES")}
                      </span>
                    </span>
                    <Link
                      href={quoteHref}
                      tabIndex={isOpen ? 0 : -1}
                      className="t-label text-accent hover:text-ink"
                    >
                      <span data-field="header.menu.desk">
                        {t(copy, "header.menu.desk", "Talk to the detailing desk →")}
                      </span>
                    </Link>
                  </div>
                  <ul className="p-2">
                    {children.map((child, i) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          tabIndex={isOpen ? 0 : -1}
                          className="group flex gap-3 rounded-[3px] px-3 py-3 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2"
                        >
                          <span className="mt-1 text-[10px] tabular-nums tracking-[0.1em] text-faint">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-2 text-[13px] font-medium text-ink group-hover:text-accent">
                              <span data-field={navKey(child.href)}>
                                {t(copy, navKey(child.href), child.label)}
                              </span>
                              <span className="opacity-0 transition-opacity group-hover:opacity-100">
                                <ArrowRight size={12} />
                              </span>
                            </span>
                            <span className="mt-1 block text-[12px] leading-snug text-faint">
                              <span data-field={`${navKey(child.href)}.blurb`}>
                                {t(copy, `${navKey(child.href)}.blurb`, child.blurb)}
                              </span>
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <AssistantTrigger className="btn btn-ghost hidden h-10 items-center gap-2 px-3 text-[11px] lg:inline-flex" />
          <Link href={quoteHref} className="btn btn-primary btn-sm hidden md:inline-flex">
            <span data-field="header.cta">{t(copy, "header.cta", "Request a quote")}</span>
            <ArrowRight size={13} />
          </Link>
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center border border-line-strong text-ink transition-colors hover:border-accent hover:text-accent lg:hidden"
          >
            <span className="relative block h-3 w-5">
              <span
                className={`absolute left-0 block h-px w-5 bg-current transition-transform duration-200 ${
                  mobileOpen ? "top-1.5 rotate-45" : "top-0"
                }`}
              />
              <span
                className={`absolute left-0 block h-px w-5 bg-current transition-opacity duration-200 ${
                  mobileOpen ? "top-1.5 opacity-0" : "top-1.5"
                }`}
              />
              <span
                className={`absolute left-0 block h-px w-5 bg-current transition-transform duration-200 ${
                  mobileOpen ? "top-1.5 -rotate-45" : "top-3"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

    </header>
  );
}
