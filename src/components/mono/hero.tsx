"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { unlockVideo } from "@/lib/unlock-video";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * The build. A 400vh pinned scene scrubs the construction film
 * (blueprint → steel frame → curtain wall → delivery) frame-perfectly
 * with scroll. Phase cards fade through at fixed points of the build
 * and a BUILD % meter rides the progress like a site report.
 */
const PHASES = [
  { at: [0.1, 0.3], code: "PH-01", name: "The Plan", line: "Every tower starts as a promise on paper." },
  { at: [0.34, 0.54], code: "PH-02", name: "The Frame", line: "Steel up. Forty floors of it, two per week." },
  { at: [0.58, 0.78], code: "PH-03", name: "The Skin", line: "Curtain wall on, weather out, fit-out begins." },
];

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const section = sectionRef.current!;
    const video = videoRef.current!;

    let duration = 0;
    let target = 0;
    let current = 0;

    const onMeta = () => {
      duration = video.duration || 0;
    };
    const onCanPlay = () => setReady(true);
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("canplay", onCanPlay);
    if (video.readyState >= 1) onMeta();
    if (video.readyState >= 3) setReady(true);

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        if (duration) target = self.progress * (duration - 0.06);
        if (pctRef.current)
          pctRef.current.textContent = String(Math.round(self.progress * 100)).padStart(2, "0");
        if (barRef.current)
          barRef.current.style.transform = `scaleY(${self.progress})`;
      },
    });

    // seeking while the file is still downloading aborts the fetch —
    // gate the lerp until the video is actually ready
    const tick = () => {
      if (!duration || video.readyState < 2) return;
      current += (target - current) * 0.14;
      if (Math.abs(video.currentTime - current) > 0.005) {
        video.currentTime = current;
      }
    };
    gsap.ticker.add(tick);
    // mobile browsers won't decode a video that has never played
    const releaseVideo = unlockVideo(video);

    // entrance
    const split = new SplitText(section.querySelector("[data-title]"), {
      type: "lines",
      mask: "lines",
    });
    const intro = gsap.timeline({ delay: 0.4 });
    intro
      .fromTo(
        split.lines,
        { yPercent: 115 },
        { yPercent: 0, stagger: 0.12, duration: 1, ease: "power4.out" }
      )
      .fromTo(
        section.querySelectorAll("[data-fade]"),
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, stagger: 0.09, duration: 0.7, ease: "power3.out" },
        "-=0.55"
      );

    // scroll choreography
    const scrub = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
      },
    });
    scrub.to("[data-hero-head]", { opacity: 0, y: -60, duration: 0.09 }, 0.05);
    PHASES.forEach((p, i) => {
      const el = `[data-phase="${i}"]`;
      scrub
        .fromTo(el, { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 0.06 }, p.at[0])
        .to(el, { opacity: 0, y: -44, duration: 0.06 }, p.at[1]);
    });
    scrub.fromTo(
      "[data-delivery]",
      { opacity: 0, y: 50 },
      { opacity: 1, y: 0, duration: 0.09 },
      0.84
    );
    scrub.to("[data-buildmeter]", { opacity: 0, duration: 0.05 }, 0.95);

    return () => {
      gsap.ticker.remove(tick);
      releaseVideo();
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("canplay", onCanPlay);
      trigger.kill();
      scrub.scrollTrigger?.kill();
      scrub.kill();
      intro.kill();
      split.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} id="top" className="relative h-[400vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-site">
        {/* poster under the video until seekable */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/plan.webp"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
        />
        <video
          ref={videoRef}
          src="/build.mp4"
          muted
          playsInline
          preload="auto"
          aria-label="Construction film — from blueprint review to finished tower"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-site/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-site/80 via-site/30 to-transparent" />

        {/* opening headline */}
        <div
          data-hero-head
          className="absolute inset-0 z-10 flex flex-col justify-end px-6 pb-24 md:px-12 md:pb-28"
        >
          <p data-fade className="mb-4 flex items-center gap-3 text-[10px] uppercase tracking-[0.45em] text-amber-safe">
            <span className="inline-block h-3 w-3 bg-amber-safe" />
            Monolith — Design · Build · Deliver
          </p>
          <h1
            data-title
            className="font-mono-display text-[clamp(2.2rem,min(6.8vw,16vh),6.8rem)] uppercase leading-[0.95] tracking-tight [text-shadow:0_2px_30px_rgba(20,21,23,0.7)]"
          >
            From blueprint
            <br />
            to skyline<span className="text-amber-safe">.</span>
          </h1>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <p data-fade className="max-w-md text-sm font-light leading-relaxed text-concrete/75">
              A design-build contractor for towers that arrive on schedule.
              Scroll — the building goes up as you go down.
            </p>
            <div data-fade className="hidden items-center gap-3 md:flex">
              <span className="text-[9px] uppercase tracking-[0.4em] text-concrete/50">
                Scroll to build
              </span>
              <span className="relative h-10 w-px overflow-hidden bg-concrete/20">
                <span className="absolute inset-x-0 top-0 h-3 animate-[cue_1.8s_ease-in-out_infinite] bg-amber-safe" />
              </span>
            </div>
          </div>
        </div>

        {/* phase cards */}
        {PHASES.map((p, i) => (
          <div
            key={p.code}
            data-phase={i}
            className={`absolute z-10 max-w-md px-6 opacity-0 md:px-12 ${
              i % 2 ? "right-0 top-[16%] text-right" : "left-0 top-[16%] text-left"
            }`}
          >
            <p className="mb-2 text-[10px] uppercase tracking-[0.45em] text-amber-safe">
              {p.code} — {p.name}
            </p>
            <p className="font-mono-display text-2xl uppercase leading-snug [text-shadow:0_2px_26px_rgba(20,21,23,0.75)] md:text-4xl">
              {p.line}
            </p>
          </div>
        ))}

        {/* delivery line */}
        <div
          data-delivery
          className="absolute inset-x-0 top-[18%] z-10 px-6 text-center opacity-0"
        >
          <p className="font-mono-display text-3xl uppercase leading-snug [text-shadow:0_2px_30px_rgba(20,21,23,0.75)] md:text-6xl">
            Delivered<span className="text-amber-safe">.</span> On time
            <span className="text-amber-safe">.</span> On budget
            <span className="text-amber-safe">.</span>
          </p>
        </div>

        {/* build meter */}
        <div
          data-buildmeter
          className="absolute right-6 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-end gap-2 md:flex"
        >
          <span className="text-[9px] uppercase tracking-[0.4em] text-concrete/50">Build</span>
          <span className="font-mono-display text-4xl tabular-nums text-amber-safe">
            <span ref={pctRef}>00</span>
            <span className="text-lg text-concrete/60">%</span>
          </span>
          <div className="mt-1 h-28 w-1 bg-concrete/15">
            {/* scaleY via inline transform only — Tailwind v4 scale-* classes
                set the separate CSS `scale` property, which would multiply in */}
            <div
              ref={barRef}
              className="h-full w-full origin-bottom bg-amber-safe"
              style={{ transform: "scaleY(0)" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
