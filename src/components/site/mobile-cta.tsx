"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { t, type Copy } from "@/lib/copy";
import { quoteHref } from "@/lib/site";

/**
 * Phone-only action bar: one primary action, shown once the reader is past
 * the hero. Hidden on tablets and up, and on the contact page where the
 * enquiry form already fills the screen.
 */
export function MobileCta({ copy }: { copy?: Copy }) {
  const pathname = usePathname() ?? "";
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - last;
        if (Math.abs(delta) < 8) return;
        last = y;
        setVisible(y > 520 && delta < 0);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  if (pathname.startsWith("/admin") || pathname.startsWith("/contact")) return null;

  return (
    <div
      data-mobile-cta
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg-deep/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-sm transition-[transform,visibility] duration-300 md:hidden ${
        visible ? "visible translate-y-0" : "invisible pointer-events-none translate-y-full"
      }`}
    >
      <Link
        href={quoteHref}
        className="btn btn-primary h-11 w-full justify-center text-[11px] tracking-[0.14em]"
      >
        <span data-field="chrome.quote">{t(copy, "chrome.quote", "Request a quote")}</span>
      </Link>
    </div>
  );
}
