"use client";

import { t, type Copy } from "@/lib/copy";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eyebrow } from "./ui";
import { CountUp } from "./motion";
import { ScrubTitle } from "./scroll-film";

const CHAPTERS = [
  {
    no: "01",
    stage: "Detailing",
    title: "Shop drawings issued against your bar schedule",
    body: "Every member gets a mark, a section and a placing drawing before a single bar is cut. Revisions are clouded, so the yard never works from a stale sheet.",
    meta: "ACI 315 · CRSI",
  },
  {
    no: "02",
    stage: "Cutting",
    title: "Cut lists reconciled to the take-off",
    body: "Bend dimensions and computed cut lengths produce bar lists the fabricator can bend straight from. Waste is optimised on the stock length you actually buy.",
    meta: "±0 computed",
  },
  {
    no: "03",
    stage: "Welding",
    title: "Weld maps and mill certificates per heat number",
    body: "Each cage carries its weld map, and every heat number is traceable to the mill certificate that came with it — filed against the package.",
    meta: "Heat traceable",
  },
  {
    no: "04",
    stage: "Galvanising",
    title: "Coating and cover checked before despatch",
    body: "Cover, coating thickness and bundle tagging are signed off against the schedule, then the bundle leaves with a tag that matches the drawing.",
    meta: "Bundle tagged",
  },
  {
    no: "05",
    stage: "Erection",
    title: "Sequence staged around your crane windows",
    body: "Erection drawings arrive in the order your site can lift them, with connection details and bolt lists per stage rather than one flat pack.",
    meta: "Stage by stage",
  },
];

function chapter(copy: Copy | undefined, i: number, part: "stage" | "title" | "body" | "meta") {
  return { key: `chapter.stage.${i + 1}.${part}`, text: t(copy, `chapter.stage.${i + 1}.${part}`, CHAPTERS[i][part]) };
}

function scrollToEl(el: HTMLElement | null, offset = 120) {
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - offset;
  const lenis = window.__lenis;
  if (lenis) lenis.scrollTo(y, { duration: 1 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

export function ChapterSection({ copy }: { copy?: Copy }) {
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<number[]>([0]);

  useEffect(() => {
    const nodes = itemRefs.current.filter(Boolean) as HTMLLIElement[];
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = nodes.indexOf(entry.target as HTMLLIElement);
          if (index < 0) continue;
          setActive(index);
          setSeen((prev) => (prev.includes(index) ? prev : [...prev, index]));
        }
      },
      { rootMargin: "-38% 0px -46% 0px", threshold: 0 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const jump = useCallback((i: number) => {
    scrollToEl(itemRefs.current[i], window.innerHeight * 0.4);
    setActive(i);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      jump(Math.min(CHAPTERS.length - 1, i + 1));
    }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      jump(Math.max(0, i - 1));
    }
  };

  return (
    <section
      id="chapters"
      className="relative overflow-hidden border-t border-line bg-bg-deep"
      aria-labelledby="chapters-title"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          background:
            "radial-gradient(50% 40% at 82% 12%, rgba(217,155,98,0.14), transparent 70%), radial-gradient(40% 35% at 8% 78%, rgba(169,104,47,0.2), transparent 72%)",
        }}
        aria-hidden
      />

      <div className="shell relative grid gap-10 py-20 md:py-28 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>
            <span data-field="chapter.eyebrow">
              {t(copy, "chapter.eyebrow", "02 — Detailing · Fabrication · Erection")}
            </span>
          </Eyebrow>
          <ScrubTitle
            id="chapters-title"
            field="chapter.title"
            text={t(copy, "chapter.title", "Raised in chapters, not in promises")}
            accent="."
            className="t-h2 mt-5 max-w-[15ch] text-ink"
          />
          <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-muted md:text-[15px]" data-field="chapter.body">
            {t(
              copy,
              "chapter.body",
              "Follow a member from bar schedule to bolted connection: shop drawings, cutting lists, weld maps and erection sequence, each stage signed off before the next begins."
            )}
          </p>

          <nav aria-label="Build chapters" className="mt-8 border-t border-line pt-5">
            <ol className="flex flex-wrap gap-x-2 gap-y-1.5">
              {CHAPTERS.map((c, i) => {
                const isActive = i === active;
                return (
                  <li key={c.no}>
                    <button
                      type="button"
                      onClick={() => jump(i)}
                      onKeyDown={(e) => onKeyDown(e, i)}
                      aria-current={isActive ? "step" : undefined}
                      className={`group flex min-h-9 items-center gap-2 border px-2.5 text-left transition-colors ${
                        isActive
                          ? "border-accent/70 bg-accent/10 text-accent"
                          : "border-transparent text-faint hover:border-line hover:text-ink"
                      }`}
                    >
                      <span className="tnum text-[10px] tracking-[0.14em]">{c.no}</span>
                      <span className="text-[11px] uppercase tracking-[0.14em]" data-field={chapter(copy, i, "stage").key}>
                        {chapter(copy, i, "stage").text}
                      </span>
                      <span
                        className={`h-1 w-1 rounded-full transition-colors ${
                          seen.includes(i) ? "bg-accent" : "bg-line-strong"
                        }`}
                        aria-hidden
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex items-center gap-3">
              <div className="relative h-px flex-1 bg-line-strong">
                <div
                  className="absolute inset-0 origin-left bg-accent transition-transform duration-500"
                  style={{ transform: `scaleX(${(active + 1) / CHAPTERS.length})` }}
                  aria-hidden
                />
              </div>
              <p className="t-label text-faint">
                <span className="tnum text-ink">{String(active + 1).padStart(2, "0")}</span> / 05
              </p>
            </div>
          </nav>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-line pt-6">
            <div>
              <dt className="t-label text-faint" data-field="chapter.stat.1.label">
                {t(copy, "chapter.stat.1.label", "Packages run")}
              </dt>
              <dd className="tnum mt-2 font-display text-2xl leading-none text-ink">
                <CountUp to={214} />
              </dd>
            </div>
            <div>
              <dt className="t-label text-faint" data-field="chapter.stat.2.label">
                {t(copy, "chapter.stat.2.label", "Stages gated")}
              </dt>
              <dd className="tnum mt-2 font-display text-2xl leading-none text-ink" data-field="chapter.stat.2.value">
                {t(copy, "chapter.stat.2.value", "5 / 5")}
              </dd>
            </div>
          </dl>

          <Link href="/process" className="btn btn-ghost mt-8 w-full sm:w-auto" data-field="chapter.cta">
            {t(copy, "chapter.cta", "Walk the build sequence")}
            <ArrowRight size={14} />
          </Link>
        </div>

        <ol className="relative">
          <span
            className="absolute bottom-2 left-[15px] top-2 w-px bg-gradient-to-b from-[var(--accent)] via-[var(--line-strong)] to-transparent"
            aria-hidden
          />
          {CHAPTERS.map((c, i) => {
            const isActive = i === active;
            return (
              <li
                key={c.no}
                ref={(node) => {
                  itemRefs.current[i] = node;
                }}
                className="group relative pl-12"
              >
                <div className="border-b border-line py-6">
                  <span
                    className={`absolute left-0 top-7 grid size-8 place-items-center rounded-full border text-[11px] font-semibold tabular-nums transition-colors duration-300 ${
                      isActive
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-line-strong bg-bg text-muted group-hover:border-accent group-hover:text-accent"
                    }`}
                  >
                    {c.no}
                  </span>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p
                      className={`t-label transition-colors ${isActive ? "text-accent" : "text-muted"}`}
                      data-field={chapter(copy, i, "stage").key}
                    >
                      {chapter(copy, i, "stage").text}
                    </p>
                    <span className="t-label text-faint" data-field={chapter(copy, i, "meta").key}>
                      {chapter(copy, i, "meta").text}
                    </span>
                  </div>
                  <h3
                    className={`mt-2 max-w-[38ch] text-[15px] font-semibold leading-snug tracking-[0.01em] transition-colors duration-300 ${
                      isActive ? "text-ink" : "text-ink-2 group-hover:text-accent-hot"
                    }`}
                    data-field={chapter(copy, i, "title").key}
                  >
                    {chapter(copy, i, "title").text}
                  </h3>
                  <p className="mt-2 max-w-[54ch] text-[13px] leading-relaxed text-muted" data-field={chapter(copy, i, "body").key}>
                    {chapter(copy, i, "body").text}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
