"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import type { Copy } from "@/lib/copy";
import { t } from "@/lib/copy";
import { ArrowRight, CheckMark } from "./ui";
import { useReducedMotion } from "./motion";
import { HeroFrame } from "./hero-frame";

export type HeroCopy = {
  eyebrow: string;
  line1: string;
  line2: string;
  line3: string;
  lead: string;
  ctaPrimary: string;
  ctaSecondary: string;
  aboutLink: string;
  proof: string[];
  facts: Array<{ value: string; label: string }>;
};

export const HERO_COPY: HeroCopy = {
  eyebrow: "Rebar drawings · BBS · Take-off",
  line1: "Every bar marked.",
  line2: "Every length",
  line3: "checked",
  lead: "Rebar shop drawings, bar bending schedules and take-offs for construction teams in the US and Canada — detailed to ACI 315, CRSI, ASTM and CSA A23.3, checked twice before they leave the studio.",
  ctaPrimary: "Request a sample BBS",
  ctaSecondary: "See a marked-up sheet",
  aboutLink: "About BBS Rebar",
  proof: [
    "ACI, ASTM and CSA codes in one team",
    "24-hour trial BBS from a clean drawing set",
    "Every sheet checked by a second detailer",
  ],
  facts: [
    { value: "24 h", label: "First BBS from a clean set" },
    { value: "98.6%", label: "First-pass approval, 12 months" },
    { value: "214", label: "Packages in the record" },
  ],
};

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const between = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));

/**
 * Home hero. Everything here runs on its own: the headline masks up, the
 * column detail on the right draws itself and finishes with a checking sweep.
 * No scroll listener drives any of it.
 */
export function StageHero({ copy = HERO_COPY }: { copy?: HeroCopy }) {
  const reduced = useReducedMotion();

  const copyRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<HTMLElement[]>([]);
  const intro = useRef(0);

  const apply = useCallback(() => {
    const t = intro.current;

    linesRef.current.forEach((el, i) => {
      const lt = easeOut(between(t, 0.1 + i * 0.1, 0.52 + i * 0.1));
      el.style.transform = `translate3d(0, ${((1 - lt) * 110).toFixed(1)}%, 0)`;
      el.style.opacity = String((0.12 + 0.88 * lt).toFixed(3));
      el.style.visibility = lt < 0.02 ? "hidden" : "visible";
    });

    const panel = easeOut(between(t, 0.28, 0.8));
    if (panelRef.current) {
      panelRef.current.style.opacity = String((0.25 + 0.75 * panel).toFixed(3));
      panelRef.current.style.transform = `translate3d(0, ${((1 - panel) * 22).toFixed(1)}px, 0)`;
    }

    const stat = easeOut(between(t, 0.56, 0.94));
    if (statsRef.current) {
      statsRef.current.style.opacity = String((0.25 + 0.75 * stat).toFixed(3));
      statsRef.current.style.transform = `translate3d(0, ${((1 - stat) * 16).toFixed(1)}px, 0)`;
    }
  }, []);

  useEffect(() => {
    linesRef.current = Array.from(
      copyRef.current?.querySelectorAll<HTMLElement>("[data-line]") ?? []
    );
    apply();
  }, [apply]);

  useEffect(() => {
    if (reduced) {
      intro.current = 1;
      apply();
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / 1900);
      intro.current = raw;
      apply();
      if (raw < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [apply, reduced]);

  return (
    <section
      id="top"
      data-hero
      className="relative border-b border-line bg-bg"
      aria-label="BBS Rebar"
    >
      <div className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(217,155,98,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(217,155,98,0.07) 1px, transparent 1px)",
            backgroundSize: "96px 96px",
          }}
        />

        <div className="shell relative z-10 pb-10 pt-24 md:pt-28 lg:pb-12 lg:pt-32">
          <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
            <div ref={copyRef}>
              <p className="t-label flex items-center gap-2 text-faint">
                <span className="h-1.5 w-1.5 bg-accent" aria-hidden />
                <span data-field="hero.eyebrow">{copy.eyebrow}</span>
              </p>

              <h1 className="mt-6 font-display text-[clamp(2.55rem,5.6vw,4.2rem)] uppercase leading-[0.92] tracking-[-0.01em] text-ink">
                <span className="block overflow-hidden pb-[0.06em]">
                  <span data-line data-upper data-field="hero.line1" className="block">
                    {copy.line1.toUpperCase()}
                  </span>
                </span>
                <span className="block overflow-hidden pb-[0.06em]">
                  <span data-line data-upper data-field="hero.line2" className="block">
                    {copy.line2.toUpperCase()}
                  </span>
                </span>
                <span className="block overflow-hidden pb-[0.06em]">
                  <span data-line data-upper data-field="hero.line3" className="block">
                    {copy.line3.toUpperCase()}
                    <span className="text-accent" data-edit-skip="1" aria-hidden>
                      .
                    </span>
                  </span>
                </span>
              </h1>

              <p className="mt-6 max-w-[46ch] text-[15px] leading-relaxed text-ink-2 md:text-base lg:mt-5">
                <span data-field="hero.lead">{copy.lead}</span>
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3 lg:mt-7">
                <Link href="/contact" className="btn btn-primary group">
                  <span data-upper data-field="hero.ctaPrimary">{copy.ctaPrimary.toUpperCase()}</span>
                  <ArrowRight size={14} />
                </Link>
                <Link href="/drawings" className="btn btn-ghost">
                  <span data-upper data-field="hero.ctaSecondary">{copy.ctaSecondary.toUpperCase()}</span>
                </Link>
              </div>

              <Link
                href="/about"
                className="link-line t-label mt-5 inline-flex items-center gap-2 text-faint hover:text-accent"
              >
                <span data-upper data-field="hero.aboutLink">{copy.aboutLink.toUpperCase()}</span>
                <ArrowRight size={11} />
              </Link>

              <ul className="hero-proof mt-8 grid gap-0 border-t border-line lg:mt-7">
                {copy.proof.map((item, index) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 border-b border-line py-3 text-[13px] text-ink-2"
                  >
                    <span className="text-accent">
                      <CheckMark size={12} />
                    </span>
                    <span data-field={`hero.proof${index + 1}`}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              ref={panelRef}
              className="relative"
              style={{ opacity: 0.25, transform: "translate3d(0, 22px, 0)" }}
            >
              <HeroFrame copy={copy as unknown as Copy} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                <span data-field="hero.frameCaption">
                  {t(
                    copy as unknown as Copy,
                    "hero.frameCaption",
                    "Live detail · Column C-12 · runs on its own"
                  )}
                </span>
                <Link href="/drawings" className="text-ink-2 transition-colors hover:text-accent">
                  <span data-field="hero.frameLink">
                    {t(copy as unknown as Copy, "hero.frameLink", "Open the set")}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div
          ref={statsRef}
          className="shell relative z-10 border-t border-line"
          style={{ opacity: 0.25, transform: "translate3d(0, 16px, 0)" }}
        >
          <dl className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {copy.facts.map((fact, index) => (
              <div key={fact.label} className="py-5 sm:px-6 sm:first:pl-0 sm:last:pr-0">
                <dt className="tnum font-display text-3xl leading-none text-ink">
                  <span data-field={`hero.fact${index + 1}Value`}>{fact.value}</span>
                </dt>
                <dd className="mt-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                  <span data-field={`hero.fact${index + 1}Label`}>{fact.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
