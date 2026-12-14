"use client";

import { useState } from "react";
import { SiteLock } from "@/components/site/site-lock";
import {
  BLOCKABLE_PAGES,
  SITE_MODES,
  type NoticeFields,
  type SiteMode,
} from "@/lib/control-shared";
import type { BrandImages } from "@/lib/brand-shared";
import type { SiteProfile } from "@/lib/settings-shared";

const MODE_LABEL: Record<SiteMode, string> = {
  live: "Live",
  maintenance: "Maintenance",
  frozen: "Frozen",
};

/**
 * The notice composer: every line a visitor sees while the site or a page is
 * held, with a live preview built from the same component the public site
 * renders. Empty fields fall back to the built-in copy, so the preview always
 * shows what a visitor would really get.
 */
export function NoticeEditor({
  action,
  brand,
  profile,
  initial,
}: {
  action: (form: FormData) => void | Promise<void>;
  brand: BrandImages;
  profile: SiteProfile;
  initial: {
    mode: SiteMode;
    until: string;
    notice: NoticeFields;
    pages: string[];
    updatedLabel: string;
  };
}) {
  const [mode, setMode] = useState<SiteMode>(initial.mode);
  const [until, setUntil] = useState(initial.until);
  const [notice, setNotice] = useState<NoticeFields>(initial.notice);
  const [pages, setPages] = useState<string[]>(initial.pages);

  const set = (field: keyof NoticeFields, value: string | boolean) =>
    setNotice((current) => ({ ...current, [field]: value }));

  const togglePage = (path: string) =>
    setPages((current) =>
      current.includes(path) ? current.filter((entry) => entry !== path) : [...current, path]
    );

  const previewMode: Exclude<SiteMode, "live"> = mode === "live" ? "maintenance" : mode;

  return (
    <form action={action} className="grid items-start gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="a-field-label mb-2">Website mode</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {SITE_MODES.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-start gap-2.5 border border-line bg-white/60 px-3 py-2.5 has-checked:border-accent has-checked:bg-accent/[0.04]"
              >
                <input
                  type="radio"
                  name="mode"
                  value={option}
                  checked={mode === option}
                  onChange={() => setMode(option)}
                  className="mt-0.5 h-4 w-4 accent-[#8a4a17]"
                />
                <span>
                  <span className="block text-[13px] font-semibold text-ink">{MODE_LABEL[option]}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-faint">
                    {option === "live"
                      ? "Everything open unless a page is blocked below."
                      : option === "maintenance"
                        ? "Notice replaces every page."
                        : "Strongest hold: notice on every page."}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Line above the title</span>
            <input
              name="eyebrow"
              value={notice.eyebrow}
              onChange={(event) => set("eyebrow", event.target.value)}
              maxLength={120}
              placeholder="Back shortly"
              className="a-input"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Title</span>
            <input
              name="title"
              value={notice.title}
              onChange={(event) => set("title", event.target.value)}
              maxLength={160}
              placeholder="Temporarily offline"
              className="a-input"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="a-field-label">Message</span>
          <textarea
            name="body"
            rows={4}
            value={notice.body}
            onChange={(event) => set("body", event.target.value)}
            maxLength={600}
            placeholder="What should people read while the page is closed?"
            className="a-input resize-y"
          />
          <span className="text-[11px] text-faint">Left empty, the standard notice is used.</span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Small print</span>
            <input
              name="note"
              value={notice.note}
              onChange={(event) => set("note", event.target.value)}
              maxLength={240}
              placeholder="Drawings already sent are safe."
              className="a-input"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Background picture (optional)</span>
            <input
              name="image"
              value={notice.image}
              onChange={(event) => set("image", event.target.value)}
              maxLength={300}
              placeholder="/uploads/plant.jpg"
              className="a-input"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Button label</span>
            <input
              name="ctaLabel"
              value={notice.ctaLabel}
              onChange={(event) => set("ctaLabel", event.target.value)}
              maxLength={60}
              placeholder="Email the desk"
              className="a-input"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Button link</span>
            <input
              name="ctaHref"
              value={notice.ctaHref}
              onChange={(event) => set("ctaHref", event.target.value)}
              maxLength={300}
              placeholder="mailto:owner@bbsrebar.in"
              className="a-input"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="a-field-label">Lift automatically at</span>
            <input
              type="datetime-local"
              name="until"
              value={until}
              onChange={(event) => setUntil(event.target.value)}
              className="a-input"
            />
            <span className="text-[11px] text-faint">The countdown on the notice uses this.</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 self-end border border-line bg-white/60 px-3 py-2.5 has-checked:border-accent">
            <input
              type="checkbox"
              name="contact"
              checked={notice.showContact}
              onChange={(event) => set("showContact", event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#8a4a17]"
            />
            <span>
              <span className="block text-[13px] font-semibold text-ink">Show contact details</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-faint">
                Email and phone from the settings appear under the notice.
              </span>
            </span>
          </label>
        </div>

        <fieldset className="flex flex-col gap-2 border-t border-line pt-4">
          <legend className="a-field-label mb-1">Block single pages</legend>
          <p className="mb-2 text-[11px] leading-relaxed text-faint">
            A ticked page shows this notice while the rest of the site stays open. Ticking a section
            blocks it and everything under it.
          </p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {BLOCKABLE_PAGES.map((page) => (
              <label
                key={page.path}
                className="flex cursor-pointer items-center gap-2 border border-line bg-white/60 px-2.5 py-2 text-[12px] has-checked:border-accent"
              >
                <input
                  type="checkbox"
                  name="page"
                  value={page.path}
                  checked={pages.includes(page.path)}
                  onChange={() => togglePage(page.path)}
                  className="h-3.5 w-3.5 accent-[#8a4a17]"
                />
                <span className="text-ink">{page.label}</span>
                <span className="ml-auto font-mono text-[10px] text-faint">{page.path}</span>
              </label>
            ))}
          </div>
          <p className="text-[11px] text-faint">
            {pages.length ? `${pages.length} page${pages.length === 1 ? "" : "s"} held` : "No single page held"}
          </p>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-[11px] text-faint">{initial.updatedLabel}</span>
          <button type="submit" className="a-btn a-btn-primary">
            Apply to website
          </button>
        </div>
      </div>

      <div className="lg:sticky lg:top-4">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
          Visitor preview · {MODE_LABEL[mode]}
        </p>
        <div className="overflow-hidden border border-line">
          <SiteLock
            inline
            compact
            mode={previewMode}
            notice={notice}
            until={mode === "live" ? "" : until}
            brand={brand}
            profile={profile}
          />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-faint">
          {mode === "live" && pages.length === 0
            ? "Nothing is shown right now: the site is live and no page is held."
            : mode === "live"
              ? "The site is live; this is what a held page shows."
              : "This is the screen every visitor gets."}
        </p>
      </div>
    </form>
  );
}
