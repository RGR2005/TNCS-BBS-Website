"use client";

import { useState } from "react";
import type { CustomSection } from "@/lib/custom-sections";
import {
  EMPTY_DATA,
  KIND_HINT,
  KIND_LABEL,
  SECTION_KINDS,
  type SectionData,
  type SectionKind,
} from "@/lib/custom-sections-shared";
import {
  createSectionAction,
  deleteSectionAction,
  hideSectionAction,
  moveSectionAction,
  updateSectionAction,
} from "@/app/admin/section-actions";

type Draft = { id?: number; kind: SectionKind; data: SectionData };

const blank = (kind: SectionKind): Draft => ({
  kind,
  data: {
    ...EMPTY_DATA,
    slides: kind === "slider" ? [{ src: "", caption: "" }] : [],
    side: "right",
  },
});

/**
 * Build drawer: sections the super admin writes here, separate from the ones in
 * the page markup. Creating, moving, hiding and deleting all save straight to
 * the database, so the preview reloads with the change the moment it lands.
 */
export function BuildPanel({
  page,
  sections,
  busy: parentBusy,
  onChanged,
  onClose,
}: {
  page: string;
  sections: CustomSection[];
  busy: boolean;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: (form: FormData) => Promise<void>, form: FormData) => {
    setBusy(true);
    try {
      await action(form);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const set = (field: keyof SectionData, value: string) =>
    setDraft((current) =>
      current ? { ...current, data: { ...current.data, [field]: value } } : current
    );

  const setSlide = (index: number, field: "src" | "caption", value: string) =>
    setDraft((current) => {
      if (!current) return current;
      const slides = current.data.slides.map((slide, position) =>
        position === index ? { ...slide, [field]: value } : slide
      );
      return { ...current, data: { ...current.data, slides } };
    });

  const addSlide = () =>
    setDraft((current) =>
      current
        ? {
            ...current,
            data: { ...current.data, slides: [...current.data.slides, { src: "", caption: "" }] },
          }
        : current
    );

  const removeSlide = (index: number) =>
    setDraft((current) =>
      current
        ? { ...current, data: { ...current.data, slides: current.data.slides.filter((_, i) => i !== index) } }
        : current
    );

  const disabled = busy || parentBusy;

  return (
    <aside className="flex min-h-0 w-full flex-col border-l border-line bg-[#f6f2e9] md:w-[360px]">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">Build</p>
          <p className="text-[13px] font-semibold text-ink">
            {sections.length} section{sections.length === 1 ? "" : "s"} on this page
          </p>
        </div>
        <button type="button" onClick={onClose} className="a-btn a-btn-ghost !px-2.5 !py-1.5 text-[12px]">
          Close
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4" data-lenis-prevent>
        {draft ? (
          <form
            key={draft.id ?? `new-${draft.kind}`}
            action={async (form) => {
              await run(draft.id ? updateSectionAction : createSectionAction, form);
              setDraft(null);
            }}
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
                {draft.id ? "Edit" : "New"} · {KIND_LABEL[draft.kind]}
              </p>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="text-[11px] text-muted underline underline-offset-2"
              >
                Cancel
              </button>
            </div>

            <input type="hidden" name="page" value={page} />
            <input type="hidden" name="kind" value={draft.kind} />
            {draft.id ? <input type="hidden" name="id" value={draft.id} /> : null}

            <label className="flex flex-col gap-1">
              <span className="a-field-label">Line above the heading</span>
              <input
                name="eyebrow"
                value={draft.data.eyebrow}
                onChange={(event) => set("eyebrow", event.target.value)}
                maxLength={160}
                className="a-input !h-9 text-[12px]"
                placeholder="How we work"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="a-field-label">Heading</span>
              <input
                name="heading"
                value={draft.data.heading}
                onChange={(event) => set("heading", event.target.value)}
                maxLength={200}
                className="a-input !h-9 text-[12px]"
                placeholder="One line that says the point"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="a-field-label">Text</span>
              <textarea
                name="body"
                value={draft.data.body}
                onChange={(event) => set("body", event.target.value)}
                rows={4}
                maxLength={1200}
                className="a-input resize-y text-[12px]"
                placeholder="Blank line between paragraphs."
              />
            </label>

            {draft.kind === "split" ? (
              <>
                <label className="flex flex-col gap-1">
                  <span className="a-field-label">Picture address</span>
                  <input
                    name="image"
                    value={draft.data.image}
                    onChange={(event) => set("image", event.target.value)}
                    maxLength={400}
                    className="a-input !h-9 text-[12px]"
                    placeholder="/uploads/plant.jpg"
                  />
                  <span className="text-[10px] text-faint">Any file under /uploads or a full https address.</span>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="a-field-label">Picture side</span>
                  <select
                    name="side"
                    value={draft.data.side}
                    onChange={(event) => set("side", event.target.value)}
                    className="a-input !h-9 text-[12px]"
                  >
                    <option value="right">Right of the text</option>
                    <option value="left">Left of the text</option>
                  </select>
                </label>
              </>
            ) : null}

            {draft.kind === "slider" ? (
              <div className="flex flex-col gap-2 border border-line bg-white/60 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="a-field-label">Slides ({draft.data.slides.length})</span>
                  <button
                    type="button"
                    onClick={addSlide}
                    className="a-btn a-btn-ghost !px-2 !py-1 text-[11px]"
                  >
                    Add image
                  </button>
                </div>
                {draft.data.slides.map((slide, index) => (
                  <div key={index} className="flex flex-col gap-1 border-t border-line pt-2 first:border-0 first:pt-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-faint">{String(index + 1).padStart(2, "0")}</span>
                      <input
                        name={`slide.${index}.src`}
                        value={slide.src}
                        onChange={(event) => setSlide(index, "src", event.target.value)}
                        maxLength={400}
                        className="a-input !h-8 flex-1 text-[12px]"
                        placeholder="/uploads/sheet-1.jpg"
                      />
                      <button
                        type="button"
                        onClick={() => removeSlide(index)}
                        aria-label={`Remove slide ${index + 1}`}
                        className="a-btn a-btn-ghost !px-2 !py-1 text-[11px]"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      name={`slide.${index}.caption`}
                      value={slide.caption}
                      onChange={(event) => setSlide(index, "caption", event.target.value)}
                      maxLength={200}
                      className="a-input !h-8 text-[12px]"
                      placeholder="Caption (optional)"
                    />
                  </div>
                ))}
                {draft.data.slides.length === 0 ? (
                  <p className="text-[11px] text-faint">No slides yet — add the first picture.</p>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="a-field-label">Button label</span>
                <input
                  name="ctaLabel"
                  value={draft.data.ctaLabel}
                  onChange={(event) => set("ctaLabel", event.target.value)}
                  maxLength={60}
                  className="a-input !h-9 text-[12px]"
                  placeholder="Send a drawing"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="a-field-label">Button link</span>
                <input
                  name="ctaHref"
                  value={draft.data.ctaHref}
                  onChange={(event) => set("ctaHref", event.target.value)}
                  maxLength={400}
                  className="a-input !h-9 text-[12px]"
                  placeholder="/contact"
                />
              </label>
            </div>

            <button type="submit" disabled={disabled} className="a-btn a-btn-primary mt-1">
              {busy ? "Saving…" : draft.id ? "Save section" : "Add section"}
            </button>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                Add a section
              </p>
              <div className="grid gap-2">
                {SECTION_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setDraft(blank(kind))}
                    className="flex flex-col items-start border border-line bg-white/60 px-3 py-2.5 text-left transition-colors hover:border-ink/40"
                  >
                    <span className="text-[12px] font-semibold text-ink">{KIND_LABEL[kind]}</span>
                    <span className="text-[11px] text-faint">{KIND_HINT[kind]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-line pt-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                On this page
              </p>
              {sections.length === 0 ? (
                <p className="text-[12px] text-muted">Nothing built yet — the page ends where the design ends.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {sections.map((section, index) => (
                    <li key={section.id} className="border border-line bg-white/60 p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-semibold text-ink">
                            {section.data.heading || section.data.eyebrow || KIND_LABEL[section.kind]}
                          </p>
                          <p className="text-[10px] uppercase tracking-[0.12em] text-faint">
                            {KIND_LABEL[section.kind]}
                            {section.kind === "slider" ? ` · ${section.data.slides.length} slide${section.data.slides.length === 1 ? "" : "s"}` : ""}
                            {section.hidden ? " · hidden" : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDraft({ id: section.id, kind: section.kind, data: section.data })}
                            className="a-btn a-btn-ghost !px-2 !py-1 text-[11px]"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <form
                          action={async (form) => {
                            form.set("delta", "-1");
                            await run(moveSectionAction, form);
                          }}
                        >
                          <input type="hidden" name="page" value={page} />
                          <input type="hidden" name="id" value={section.id} />
                          <button
                            type="submit"
                            disabled={disabled || index === 0}
                            aria-label={`Move ${section.data.heading || "section"} up`}
                            className="a-btn a-btn-ghost !px-2 !py-1 text-[11px]"
                          >
                            ↑
                          </button>
                        </form>
                        <form
                          action={async (form) => {
                            form.set("delta", "1");
                            await run(moveSectionAction, form);
                          }}
                        >
                          <input type="hidden" name="page" value={page} />
                          <input type="hidden" name="id" value={section.id} />
                          <button
                            type="submit"
                            disabled={disabled || index === sections.length - 1}
                            aria-label={`Move ${section.data.heading || "section"} down`}
                            className="a-btn a-btn-ghost !px-2 !py-1 text-[11px]"
                          >
                            ↓
                          </button>
                        </form>
                        <form
                          action={async (form) => {
                            form.set("hidden", section.hidden ? "0" : "1");
                            await run(hideSectionAction, form);
                          }}
                        >
                          <input type="hidden" name="page" value={page} />
                          <input type="hidden" name="id" value={section.id} />
                          <button type="submit" disabled={disabled} className="a-btn a-btn-ghost !px-2 !py-1 text-[11px]">
                            {section.hidden ? "Show" : "Hide"}
                          </button>
                        </form>
                        <form
                          action={async (form) => {
                            await run(deleteSectionAction, form);
                          }}
                        >
                          <input type="hidden" name="page" value={page} />
                          <input type="hidden" name="id" value={section.id} />
                          <button type="submit" disabled={disabled} className="a-btn a-btn-danger !px-2 !py-1 text-[11px]">
                            Delete
                          </button>
                        </form>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
