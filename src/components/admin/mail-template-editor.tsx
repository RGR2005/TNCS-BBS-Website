"use client";

import { useRef, useState } from "react";
import {
  MAIL_TOKENS,
  renderEnquiryEmail,
  type MailTemplate,
  type TemplateBrand,
  type TemplateEnquiry,
} from "@/lib/mail-template";
import { saveMailTemplateAction } from "@/app/admin/actions";

type Field = "subject" | "intro" | "footer";

export function MailTemplateEditor({
  template,
  sample,
  brand,
  adminLink,
  limits,
}: {
  template: MailTemplate;
  sample: TemplateEnquiry;
  brand: TemplateBrand;
  adminLink: string;
  limits: { subject: number; intro: number; footer: number };
}) {
  const [values, setValues] = useState<MailTemplate>(template);
  const [lastField, setLastField] = useState<Field>("intro");
  const [plain, setPlain] = useState(false);
  const subjectRef = useRef<HTMLInputElement>(null);
  const introRef = useRef<HTMLTextAreaElement>(null);
  const footerRef = useRef<HTMLTextAreaElement>(null);

  const rendered = renderEnquiryEmail(values, sample, brand, adminLink);

  function set(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function insertToken(token: string) {
    const field = lastField;
    const element =
      field === "subject" ? subjectRef.current : field === "intro" ? introRef.current : footerRef.current;
    const current = values[field];
    if (!element) {
      set(field, `${current}${current && !current.endsWith(" ") ? " " : ""}${token}`);
      return;
    }
    const start = element.selectionStart ?? current.length;
    const end = element.selectionEnd ?? current.length;
    const next = `${current.slice(0, start)}${token}${current.slice(end)}`;
    set(field, next);
    requestAnimationFrame(() => {
      element.focus();
      const caret = start + token.length;
      element.setSelectionRange(caret, caret);
    });
  }

  const counts: Array<{ field: Field; value: string; limit: number }> = [
    { field: "subject", value: values.subject, limit: limits.subject },
    { field: "intro", value: values.intro, limit: limits.intro },
    { field: "footer", value: values.footer, limit: limits.footer },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <form action={saveMailTemplateAction} className="min-w-0 space-y-4">
        <div>
          <label htmlFor="tpl-subject" className="a-field-label">
            <span>Subject line</span>
            <span className="text-[10px] font-normal normal-case tracking-normal text-faint">
              {values.subject.length}/{limits.subject}
            </span>
          </label>
          <input
            id="tpl-subject"
            ref={subjectRef}
            className="a-input mt-1.5"
            type="text"
            name="subject"
            value={values.subject}
            maxLength={limits.subject}
            onChange={(event) => set("subject", event.target.value)}
            onFocus={() => setLastField("subject")}
          />
        </div>

        <div>
          <label htmlFor="tpl-intro" className="a-field-label">
            <span>Opening paragraph</span>
            <span className="text-[10px] font-normal normal-case tracking-normal text-faint">
              {values.intro.length}/{limits.intro}
            </span>
          </label>
          <textarea
            id="tpl-intro"
            ref={introRef}
            className="a-input mt-1.5 min-h-[92px] resize-y"
            name="intro"
            value={values.intro}
            maxLength={limits.intro}
            onChange={(event) => set("intro", event.target.value)}
            onFocus={() => setLastField("intro")}
          />
        </div>

        <div>
          <label htmlFor="tpl-footer" className="a-field-label">
            <span>Sign-off at the end</span>
            <span className="text-[10px] font-normal normal-case tracking-normal text-faint">
              {values.footer.length}/{limits.footer}
            </span>
          </label>
          <textarea
            id="tpl-footer"
            ref={footerRef}
            className="a-input mt-1.5 min-h-[120px] resize-y font-mono text-[12.5px] leading-relaxed"
            name="footer"
            value={values.footer}
            maxLength={limits.footer}
            onChange={(event) => set("footer", event.target.value)}
            onFocus={() => setLastField("footer")}
          />
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">
            One line per row. This is the company block that closes every email — name, tagline,
            phone, email and address come from Settings.
          </p>
        </div>

        <div className="border border-line bg-[#fffdf8] px-3 py-3">
          <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-faint">
            Insert into “{lastField === "subject" ? "subject" : lastField === "intro" ? "opening" : "sign-off"}”
          </p>
          <div className="flex flex-wrap gap-1.5">
            {MAIL_TOKENS.map((entry) => (
              <button
                key={entry.token}
                type="button"
                onClick={() => insertToken(entry.token)}
                className="border border-line bg-white px-2 py-1 text-[11px] text-ink-2 transition-colors hover:border-[#b02f16] hover:text-[#b02f16]"
                title={entry.label}
              >
                {entry.token}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-[11.5px] text-faint">
            {counts.some((entry) => entry.value.length > entry.limit)
              ? "Over the limit: shorten the line before saving."
              : "Applies to the next enquiry. Tokens fill in automatically."}
          </p>
          <button type="submit" className="a-btn a-btn-primary">
            Save template
          </button>
        </div>
      </form>

      <div className="min-w-0 lg:sticky lg:top-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border border-line border-b-0 bg-[#fffdf8] px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Preview · sample enquiry</p>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setPlain(false)}
              className={`px-2 py-1 text-[11px] ${plain ? "text-faint" : "bg-[#171a1c] text-[#f4f1ea]"}`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => setPlain(true)}
              className={`px-2 py-1 text-[11px] ${plain ? "bg-[#171a1c] text-[#f4f1ea]" : "text-faint"}`}
            >
              Plain text
            </button>
          </div>
        </div>
        <div className="border border-line bg-[#e9e4d9] p-2 sm:p-3">
          <div className="mb-2 bg-white px-3 py-2">
            <span className="block text-[10px] uppercase tracking-[0.16em] text-faint">Subject</span>
            <span className="mt-0.5 block break-words text-[12px] font-medium text-ink">
              {rendered.subject || "(empty)"}
            </span>
          </div>
          {plain ? (
            <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap break-words bg-white px-3 py-3 text-[11.5px] leading-relaxed text-ink-2">
              {rendered.text}
            </pre>
          ) : (
            <iframe
              title="Email preview"
              className="h-[520px] w-full border-0 bg-white"
              // The same renderer the server sends with, so the preview cannot drift.
              srcDoc={rendered.html}
            />
          )}
        </div>
      </div>
    </div>
  );
}
