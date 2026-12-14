"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SliderSlide = { src: string; caption: string };

/**
 * Image slider for a built section. Scroll-snap does the moving, so it works
 * with a trackpad, a finger and the arrow buttons without a dependency; the
 * dots and the counter read the real scroll position, so a swipe keeps them in
 * step. Motion is the browser's own smooth scroll, which reduced-motion turns
 * off by itself.
 */
export function ImageSlider({ slides, label }: { slides: SliderSlide[]; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const slide = track.children[index] as HTMLElement | undefined;
    if (!slide) return;
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const width = track.clientWidth || 1;
      setActive(Math.round(track.scrollLeft / width));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  if (slides.length === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
    >
      <div
        ref={trackRef}
        data-cursor="grab"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, index) => (
          <figure
            key={`${slide.src}-${index}`}
            className="w-full shrink-0 snap-center"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}`}
          >
            <div className="relative aspect-[16/10] overflow-hidden border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.src}
                alt={slide.caption || `Slide ${index + 1}`}
                loading={index === 0 ? "eager" : "lazy"}
                className="h-full w-full object-cover"
              />
            </div>
            {slide.caption ? (
              <figcaption className="mt-2 flex items-baseline gap-2 text-[12px] text-muted">
                <span className="font-mono text-[10px] text-faint">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {slide.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>

      {slides.length > 1 ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose a slide">
            {slides.map((slide, index) => (
              <button
                key={`dot-${index}`}
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={`Slide ${index + 1}`}
                onClick={() => goTo(index)}
                className={`h-1.5 w-6 border border-line transition-colors ${
                  index === active ? "bg-accent" : "bg-transparent hover:bg-ink/20"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] text-faint">
              {String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => goTo(Math.max(0, active - 1))}
              disabled={active === 0}
              aria-label="Previous slide"
              className="flex h-8 w-8 items-center justify-center border border-line text-ink transition-colors hover:border-ink/40 disabled:opacity-30"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => goTo(Math.min(slides.length - 1, active + 1))}
              disabled={active >= slides.length - 1}
              aria-label="Next slide"
              className="flex h-8 w-8 items-center justify-center border border-line text-ink transition-colors hover:border-ink/40 disabled:opacity-30"
            >
              →
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
