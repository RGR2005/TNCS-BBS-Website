"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Magnetic } from "./motion";

gsap.registerPlugin(ScrollTrigger, SplitText);

/* ---------------- nav ---------------- */

export function MonoNav() {
  useEffect(() => {
    const el = document.querySelector("header[data-nav]");
    const onScroll = () =>
      el?.classList.toggle("backdrop-blur-md", window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header data-nav className="fixed inset-x-0 top-0 z-50 transition-all">
      <nav className="flex items-center justify-between px-6 py-5 md:px-10">
        <a href="#top" className="flex items-center gap-2.5 font-mono-display text-base uppercase tracking-[0.2em]">
          <span className="inline-block h-3.5 w-3.5 bg-amber-safe" />
          Monolith
        </a>
        <ul className="hidden gap-9 text-[10px] uppercase tracking-[0.3em] text-steel md:flex">
          {["Numbers", "Projects", "Capabilities"].map((l) => (
            <li key={l}>
              <a href={`#${l.toLowerCase()}`} className="transition-colors hover:text-concrete">
                {l}
              </a>
            </li>
          ))}
        </ul>
        <Magnetic>
          <a
            href="#contact"
            className="bg-amber-safe px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.25em] text-site transition-transform hover:scale-[1.03]"
          >
            Start a project
          </a>
        </Magnetic>
      </nav>
    </header>
  );
}

/* ---------------- numbers ---------------- */

const STATS = [
  { value: 2.4, decimals: 1, suffix: "M", label: "Square feet delivered" },
  { value: 41, decimals: 0, suffix: "", label: "Towers topped out" },
  { value: 98.6, decimals: 1, suffix: "%", label: "On-schedule completion" },
  { value: 0.12, decimals: 2, suffix: "", label: "TRIR safety rating" },
];

export function Numbers() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const target = parseFloat(el.dataset.count!);
        const decimals = parseInt(el.dataset.decimals || "0", 10);
        const state = { v: 0 };
        gsap.to(state, {
          v: target,
          duration: 1.8,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
          onUpdate: () => {
            el.textContent = state.v.toFixed(decimals);
          },
        });
      });
      gsap.fromTo(
        root.querySelectorAll("[data-cell]"),
        { opacity: 0, y: 36 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.09,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: { trigger: root, start: "top 72%", once: true },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="numbers" className="bg-concrete py-28 text-site md:py-36">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <div className="mb-16 flex items-baseline justify-between">
          <p className="text-[10px] uppercase tracking-[0.45em] text-amber-deep">
            01 — The record
          </p>
          <p className="text-[9px] uppercase tracking-[0.3em] text-site/50">
            Audited annually · bonded to $500M
          </p>
        </div>
        <div className="dim-line mb-14" />
        <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} data-cell>
              <p className="font-mono-display text-6xl tabular-nums tracking-tight md:text-7xl">
                <span data-count={s.value} data-decimals={s.decimals}>0</span>
                <span className="text-amber-deep">{s.suffix}</span>
              </p>
              <p className="mt-3 text-[10px] uppercase tracking-[0.3em] text-site/60">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- projects index with hover preview ---------------- */

const PROJECTS = [
  { name: "Meridian Tower", sector: "Commercial", size: "62 floors", year: "2026", img: "/img/tower.webp" },
  { name: "Southbank Yards", sector: "Mixed-use", size: "1.1M sq ft", year: "2025", img: "/img/skin.webp" },
  { name: "Foundry Hall", sector: "Institutional", size: "44 floors", year: "2024", img: "/img/frame.webp" },
  { name: "Cascade Health Campus", sector: "Healthcare", size: "380K sq ft", year: "2024", img: "/img/plan.webp" },
  { name: "Port & Ninth", sector: "Residential", size: "51 floors", year: "2023", img: "/img/tower.webp" },
  { name: "Axle Logistics Hub", sector: "Industrial", size: "720K sq ft", year: "2022", img: "/img/frame.webp" },
];

export function Projects() {
  const ref = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const preview = previewRef.current!;
    const fine = window.matchMedia("(pointer: fine)").matches;

    const x = gsap.quickTo(preview, "x", { duration: 0.35, ease: "power3" });
    const y = gsap.quickTo(preview, "y", { duration: 0.35, ease: "power3" });
    const onMove = (e: MouseEvent) => {
      x(e.clientX + 28);
      y(e.clientY - 110);
    };
    if (fine) window.addEventListener("mousemove", onMove);
    // hide the preview whenever the page scrolls — covers pointer leaving
    // the rows without a mouseleave (touch, keyboard, programmatic scroll)
    const onScrollHide = () => {
      gsap.to(preview, { opacity: 0, scale: 0.92, duration: 0.25 });
    };
    window.addEventListener("scroll", onScrollHide, { passive: true });

    const ctx = gsap.context(() => {
      gsap.fromTo(
        root.querySelectorAll("[data-row]"),
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.07,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: { trigger: root, start: "top 72%", once: true },
        }
      );
    }, root);

    return () => {
      if (fine) window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", onScrollHide);
      ctx.revert();
    };
  }, []);

  const show = (img?: string) => {
    const el = previewRef.current!;
    if (img) {
      el.src = img;
      gsap.to(el, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" });
    } else {
      gsap.to(el, { opacity: 0, scale: 0.92, duration: 0.25 });
    }
  };

  return (
    <section ref={ref} id="projects" className="relative py-28 md:py-40">
      {/* floating preview */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={previewRef}
        alt=""
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[70] hidden w-72 border border-concrete/20 opacity-0 md:block"
      />
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <div className="mb-16 flex items-baseline justify-between">
          <p className="text-[10px] uppercase tracking-[0.45em] text-amber-safe">
            02 — Selected work
          </p>
          <p className="text-[9px] uppercase tracking-[0.3em] text-steel">
            2019 — 2026
          </p>
        </div>
        <ol className="border-t border-concrete/12">
          {PROJECTS.map((p) => (
            <li
              key={p.name}
              data-row
              onMouseEnter={() => show(p.img)}
              onMouseLeave={() => show(undefined)}
              className="group grid cursor-pointer grid-cols-[1fr_auto] items-baseline gap-4 border-b border-concrete/12 py-7 transition-colors duration-300 hover:bg-concrete/[0.04] md:grid-cols-[1fr_10rem_8rem_4rem] md:py-9"
            >
              <h3 className="font-mono-display text-2xl uppercase tracking-tight transition-transform duration-500 group-hover:translate-x-3 md:text-4xl">
                {p.name}
                <span className="ml-3 align-middle text-base text-amber-safe opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  ↗
                </span>
              </h3>
              <span className="hidden text-[10px] uppercase tracking-[0.25em] text-steel md:block">
                {p.sector}
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.25em] text-steel md:block">
                {p.size}
              </span>
              <span className="text-right text-[10px] tracking-[0.25em] text-steel">
                {p.year}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- capabilities ---------------- */

const CAPS = [
  {
    idx: "01",
    name: "Design-Build",
    copy: "One contract, one team, no finger-pointing. Architects and builders in the same room from the first sketch.",
  },
  {
    idx: "02",
    name: "Preconstruction",
    copy: "Budgets that hold because they were real on day one. GMP within 2% on our last eleven towers.",
  },
  {
    idx: "03",
    name: "Self-Perform Concrete",
    copy: "Our own crews, our own formwork, our own schedule. The critical path stays in our hands.",
  },
  {
    idx: "04",
    name: "BIM / VDC",
    copy: "Every clash caught on screen costs nothing. We model to LOD 400 before mobilizing a single crane.",
  },
];

export function Capabilities() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        root.querySelectorAll("[data-cap]"),
        { opacity: 0, y: 44 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: root, start: "top 70%", once: true },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="capabilities" className="bg-site-soft py-28 md:py-40">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <div className="mb-16 flex items-baseline justify-between">
          <p className="text-[10px] uppercase tracking-[0.45em] text-amber-safe">
            03 — Capabilities
          </p>
          <p className="text-[9px] uppercase tracking-[0.3em] text-steel">
            Self-perform ratio 62%
          </p>
        </div>
        <div className="grid gap-px overflow-hidden bg-concrete/12 md:grid-cols-2">
          {CAPS.map((c) => (
            <article key={c.idx} data-cap className="group bg-site-soft p-10 transition-colors duration-300 hover:bg-site md:p-12">
              <div className="mb-8 flex items-center justify-between">
                <span className="text-[10px] tracking-[0.3em] text-amber-safe">/{c.idx}</span>
                <span className="dim-line w-16" />
              </div>
              <h3 className="mb-4 font-mono-display text-2xl uppercase tracking-tight md:text-3xl">
                {c.name}
              </h3>
              <p className="max-w-sm text-sm font-light leading-relaxed text-steel">
                {c.copy}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- contact ---------------- */

export function Contact() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const split = new SplitText(root.querySelector("[data-contact-title]"), {
      type: "lines",
      mask: "lines",
    });
    const tl = gsap.fromTo(
      split.lines,
      { yPercent: 115 },
      {
        yPercent: 0,
        stagger: 0.1,
        duration: 0.9,
        ease: "power4.out",
        scrollTrigger: { trigger: root, start: "top 68%", once: true },
      }
    );
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      split.revert();
    };
  }, []);

  return (
    <section ref={ref} id="contact" className="py-28 md:py-40">
      <div className="mx-auto grid max-w-6xl gap-14 px-6 md:grid-cols-2 md:px-10">
        <div>
          <p className="mb-4 text-[10px] uppercase tracking-[0.45em] text-amber-safe">
            04 — Start a project
          </p>
          <h2
            data-contact-title
            className="font-mono-display text-[clamp(2.2rem,5.5vw,4.6rem)] uppercase leading-[1.0] tracking-tight"
          >
            Bring us the
            <br />
            napkin sketch<span className="text-amber-safe">.</span>
          </h2>
          <p className="mt-7 max-w-sm text-sm font-light leading-relaxed text-steel">
            We price it, schedule it, and tell you the truth about both —
            inside ten working days.
          </p>
          <div className="mt-10 space-y-1 border-l-2 border-amber-safe pl-5 text-sm font-light text-steel">
            <p className="text-concrete">Estimating desk</p>
            <p>+1 (312) 555-0177</p>
            <p className="text-amber-safe">bids@monolith.build</p>
          </div>
        </div>

        <form className="flex flex-col gap-6 self-center" onSubmit={(e) => e.preventDefault()}>
          <div className="grid gap-6 md:grid-cols-2">
            {["Name", "Company"].map((label) => (
              <label key={label} className="block">
                <span className="mb-2 block text-[10px] uppercase tracking-[0.3em] text-steel">
                  {label}
                </span>
                <input className="w-full border-b border-concrete/25 bg-transparent py-2.5 font-light text-concrete outline-none transition-colors focus:border-amber-safe" />
              </label>
            ))}
          </div>
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.3em] text-steel">
              Email
            </span>
            <input
              type="email"
              className="w-full border-b border-concrete/25 bg-transparent py-2.5 font-light text-concrete outline-none transition-colors focus:border-amber-safe"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.3em] text-steel">
              The project
            </span>
            <textarea
              rows={3}
              className="w-full resize-none border-b border-concrete/25 bg-transparent py-2.5 font-light text-concrete outline-none transition-colors focus:border-amber-safe"
            />
          </label>
          <Magnetic className="mt-2 self-start">
            <button
              type="submit"
              className="bg-amber-safe px-10 py-4 text-[11px] font-bold uppercase tracking-[0.3em] text-site transition-transform hover:scale-[1.03]"
            >
              Request a bid
            </button>
          </Magnetic>
        </form>
      </div>
    </section>
  );
}

/* ---------------- footer ---------------- */

export function Footer() {
  return (
    <footer className="border-t border-concrete/12 pt-14">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-8 pb-12">
          <div>
            <p className="flex items-center gap-2.5 font-mono-display text-base uppercase tracking-[0.2em]">
              <span className="inline-block h-3.5 w-3.5 bg-amber-safe" />
              Monolith
            </p>
            <p className="mt-3 max-w-xs text-xs font-light leading-relaxed text-steel">
              Design-build general contractor. Chicago · Austin · Toronto.
            </p>
          </div>
          <ul className="flex gap-8 text-[10px] uppercase tracking-[0.3em] text-steel">
            {["Safety", "Careers", "Subcontractors", "EMR 0.62"].map((l) => (
              <li key={l}>
                <a href="#" className="transition-colors hover:text-concrete">
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="overflow-hidden">
        <p aria-hidden className="text-stroke-concrete pointer-events-none -mb-3 text-center font-mono-display text-[16.5vw] uppercase leading-[0.8] md:-mb-7">
          Monolith
        </p>
      </div>
      <div className="border-t border-concrete/12 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 text-[9px] font-light uppercase tracking-[0.25em] text-steel md:flex-row md:px-10">
          <p>© 2026 Monolith Construction (fictional)</p>
          <p>Scroll-build template — the tower rises as you read</p>
          <p>Lic. GC-104-772 · Bonded & insured</p>
        </div>
      </div>
    </footer>
  );
}
