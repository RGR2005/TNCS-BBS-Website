"use client";

import { useState } from "react";
import type { ContactEntry } from "@/lib/settings-shared";

/**
 * Extra numbers or addresses as rows the desk can add and remove without
 * leaving the form: rows post as parallel `phoneLabel` / `phoneValue` arrays
 * (or email), so `saveSettingsAction` reads the whole list in one save.
 * The primary value stays in its own box above — these are the runners-up
 * (a sales line, a night desk, a second inbox).
 */
export function ContactExtras({
  kind,
  rows,
  max = 5,
}: {
  kind: "phone" | "email";
  rows: ContactEntry[];
  max?: number;
}) {
  const [items, setItems] = useState<ContactEntry[]>(rows);
  const phone = kind === "phone";
  const heading = phone ? "More numbers" : "More addresses";
  const hint = phone
    ? "Each one gets its own dial link in the footer and on the contact page. Country code first."
    : "Each one gets its own mail link in the footer and on the contact page. Leave a row empty to drop it.";

  const update = (index: number, patch: Partial<ContactEntry>) => {
    setItems((current) =>
      current.map((item, position) => (position === index ? { ...item, ...patch } : item))
    );
  };

  return (
    <fieldset className="min-w-0 border border-line px-4 py-3">
      <legend className="t-label px-1.5 text-ink-2">{heading}</legend>
      <p className="max-w-[62ch] text-[12px] leading-snug text-faint">{hint}</p>

      {items.length ? (
        <ul className="mt-3 grid gap-2">
          {items.map((item, index) => (
            <li key={index} className="grid items-start gap-2 sm:grid-cols-[150px_1fr_auto]">
              <input
                name={`${kind}Label`}
                value={item.label}
                onChange={(event) => update(index, { label: event.target.value })}
                maxLength={32}
                placeholder={phone ? "US desk" : "Sales"}
                aria-label={`${heading} row ${index + 1} label`}
                className="field"
                spellCheck={false}
                autoComplete="off"
              />
              <input
                name={`${kind}Value`}
                value={item.value}
                onChange={(event) => update(index, { value: event.target.value })}
                type={phone ? "tel" : "email"}
                inputMode={phone ? "tel" : "email"}
                maxLength={80}
                title={phone ? "6 to 20 digits, country code first." : undefined}
                placeholder={phone ? "+1 307 555 0142" : "sales@example.com"}
                aria-label={`${heading} row ${index + 1} value`}
                className="field"
                spellCheck={false}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setItems((current) => current.filter((_, position) => position !== index))}
                className="a-btn a-btn-ghost a-btn-mini"
                aria-label={`Remove ${heading.toLowerCase()} row ${index + 1}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[12px] leading-snug text-muted">
          {phone ? "No extra numbers yet." : "No extra addresses yet."} The primary one above is
          enough on its own.
        </p>
      )}

      <button
        type="button"
        onClick={() => setItems((current) => [...current, { label: "", value: "" }])}
        disabled={items.length >= max}
        className="a-btn a-btn-ghost a-btn-mini mt-3 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {phone ? "+ Add a number" : "+ Add an address"}
      </button>
      {items.length >= max ? (
        <span className="ml-2 text-[11px] text-faint">Up to {max}.</span>
      ) : null}
    </fieldset>
  );
}
