"use client";

import { useRef, useState } from "react";
import { t, type Copy } from "@/lib/copy";
import {
  checkEnquiry,
  EMPTY_ENQUIRY,
  ENQUIRY_SCOPES,
  ENQUIRY_TONNAGES,
  type EnquiryDraft,
} from "@/lib/enquiry-form";
import { CheckMark } from "./ui";
import { STATIC_EXPORT } from "@/lib/static-mode";
import { sendStaticEnquiry } from "@/lib/static-enquiry";

type Values = EnquiryDraft;
type Errors = Partial<Record<keyof Values, string>>;
type Status = "idle" | "submitting" | "success" | "error";

const EMPTY: Values = EMPTY_ENQUIRY;
const SCOPES = ENQUIRY_SCOPES;
const TONNAGES = ENQUIRY_TONNAGES;

/**
 * Every line and placeholder here is a key in the copy store, so the admin can
 * rewrite the enquiry form in the visual editor like any other page text.
 */
const K = {
  title: "form.title",
  time: "form.time",
  offline: "form.offline",
  retry: "form.retry",
  name: "form.name.label",
  namePh: "form.name.ph",
  company: "form.company.label",
  companyPh: "form.company.ph",
  email: "form.email.label",
  emailPh: "form.email.ph",
  phone: "form.phone.label",
  phonePh: "form.phone.ph",
  scope: "form.scope.label",
  scopePh: "form.scope.ph",
  tonnage: "form.tonnage.label",
  tonnagePh: "form.tonnage.ph",
  location: "form.location.label",
  locationPh: "form.location.ph",
  needed: "form.needed.label",
  neededPh: "form.needed.ph",
  notes: "form.notes.label",
  notesPh: "form.notes.ph",
  optional: "form.optional",
  hintBefore: "form.hint.before",
  hintAfter: "form.hint.after",
  privacy: "form.privacy",
  send: "form.send",
  sending: "form.sending",
  doneTitle: "form.done.title",
  doneLead: "form.done.lead",
  doneTail: "form.done.tail",
  doneScope: "form.done.scope",
  doneTonnage: "form.done.tonnage",
  doneReply: "form.done.reply",
  doneUnstated: "form.done.unstated",
  again: "form.done.again",
};

function validate(values: Values): Errors {
  return checkEnquiry(values);
}

export function QuoteForm({ c, mailTo = "" }: { c?: Copy; mailTo?: string }) {
  const line = (key: string, fallback: string) => t(c, key, fallback);
  const [values, setValues] = useState<Values>(EMPTY);
  // Static copy without a form key: the enquiry went to the visitor's mail app.
  const [mailApp, setMailApp] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState<{ offline: boolean; message: string } | null>(null);
  const [reference, setReference] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const update = (key: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
    if (status === "error") setStatus("idle");
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus("error");
      const first = Object.keys(found)[0];
      formRef.current?.querySelector<HTMLElement>(`#field-${first}`)?.focus();
      return;
    }

    setStatus("submitting");
    setFailure(null);
    setMailApp(false);

    if (STATIC_EXPORT) {
      try {
        const result = await sendStaticEnquiry(values, mailTo);
        if (result.kind === "failed") {
          setFailure({ offline: false, message: result.message });
          setStatus("error");
          return;
        }
        setMailApp(result.kind === "mail-app");
        setReference(result.reference);
        setStatus("success");
      } catch {
        setFailure({ offline: true, message: "" });
        setStatus("error");
      }
      return;
    }

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload: {
        reference?: string;
        fieldErrors?: Errors;
        error?: string;
      } = await response.json().catch(() => ({}));

      if (response.status === 422 && payload.fieldErrors) {
        setErrors(payload.fieldErrors);
        setStatus("error");
        return;
      }
      if (!response.ok || !payload.reference) {
        setFailure({ offline: false, message: payload.error || "" });
        setStatus("error");
        return;
      }

      setReference(payload.reference);
      setStatus("success");
    } catch {
      setFailure({ offline: true, message: "" });
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div
        className="border border-line bg-surface p-6 md:p-10"
        role="status"
        aria-live="polite"
      >
        <span className="flex h-11 w-11 items-center justify-center border border-accent text-accent">
          <CheckMark size={20} />
        </span>
        <h3 className="t-h3 mt-6 text-ink">
          <span data-field={K.doneTitle}>{line(K.doneTitle, "Drawing logged. Reference")}</span>{" "}
          {reference}.
        </h3>
        {mailApp ? (
          <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-ink-2">
            Your email app has opened with this enquiry filled in. Press Send there to reach the
            studio{mailTo ? ` at ${mailTo}` : ""}.
          </p>
        ) : null}
        <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-muted">
          <span data-field={K.doneLead}>
            {line(K.doneLead, "The studio replies within one working day,")}
          </span>{" "}
          {values.name.trim() ? `starting with ${values.name.trim().split(" ")[0]}` : "starting with you"}.
          <span data-field={K.doneTail}>
            {line(K.doneTail, "A senior detailer reads every enquiry — no call centre.")}
          </span>
        </p>
        <dl className="mt-6 divide-y divide-[var(--line)] border-y border-line text-sm">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-faint">
              <span data-field={K.doneScope}>{line(K.doneScope, "Scope")}</span>
            </dt>
            <dd className="text-right text-ink-2">{values.scope}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-faint">
              <span data-field={K.doneTonnage}>{line(K.doneTonnage, "Tonnage band")}</span>
            </dt>
            <dd className="text-right text-ink-2">
              {values.tonnage || line(K.doneUnstated, "Not stated")}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-faint">
              <span data-field={K.doneReply}>{line(K.doneReply, "Reply to")}</span>
            </dt>
            <dd className="text-right text-ink-2">{values.email}</dd>
          </div>
        </dl>
        <button
          type="button"
          className="btn btn-ghost mt-6"
          onClick={() => {
            setValues(EMPTY);
            setErrors({});
            setReference("");
            setStatus("idle");
          }}
        >
          <span data-field={K.again}>{line(K.again, "Send another enquiry")}</span>
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="border border-line bg-surface/60 p-5 md:p-8">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h2 className="t-h3 text-ink">
          <span data-field={K.title}>{line(K.title, "Project enquiry")}</span>
        </h2>
        <span className="t-label text-faint">
          <span data-field={K.time}>{line(K.time, "2 min")}</span>
        </span>
      </div>

      {failure ? (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-3 border border-alert/50 bg-alert/10 p-4 text-sm text-ink sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            {failure.offline ? (
              <>
                <span data-field={K.offline}>
                  {line(
                    K.offline,
                    "You appear to be offline, so the enquiry did not send. Your text is still here — reconnect and send it again."
                  )}
                </span>
              </>
            ) : (
              failure.message || line(K.retry, "The enquiry did not send. Please try again.")
            )}
          </p>
          <button type="submit" className="btn btn-ghost btn-sm shrink-0">
            <span data-field={K.retry}>{line(K.retry, "Retry")}</span>
          </button>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field c={c} labelKey={K.name} label="Name" name="name" error={errors.name} required>
          <input
            id="field-name"
            name="name"
            className="field"
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "err-name" : undefined}
            placeholder={line(K.namePh, "Project engineer, estimator, PM")}
            data-field-ph={K.namePh}
          />
        </Field>
        <Field c={c} labelKey={K.company} label="Company" name="company">
          <input
            id="field-company"
            name="company"
            className="field"
            autoComplete="organization"
            value={values.company}
            onChange={(e) => update("company", e.target.value)}
            placeholder={line(K.companyPh, "GC, owner or consultant")}
            data-field-ph={K.companyPh}
          />
        </Field>
        <Field c={c} labelKey={K.email} label="Email" name="email" error={errors.email} required>
          <input
            id="field-email"
            name="email"
            type="email"
            inputMode="email"
            className="field"
            autoComplete="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "err-email" : undefined}
            placeholder={line(K.emailPh, "you@company.com")}
            data-field-ph={K.emailPh}
          />
        </Field>
        <Field c={c} labelKey={K.phone} label="Phone" name="phone" error={errors.phone} required>
          <input
            id="field-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            className="field tnum"
            autoComplete="tel"
            value={values.phone}
            onChange={(e) => update("phone", e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "err-phone" : undefined}
            placeholder={line(K.phonePh, "+91 98xxx xxxxx")}
            data-field-ph={K.phonePh}
          />
        </Field>
        <Field c={c} labelKey={K.scope} label="Scope" name="scope" error={errors.scope} required>
          <select
            id="field-scope"
            name="scope"
            className="field"
            value={values.scope}
            onChange={(e) => update("scope", e.target.value)}
            aria-invalid={Boolean(errors.scope)}
            aria-describedby={errors.scope ? "err-scope" : undefined}
            data-field-ph={K.scopePh}
          >
            <option value="">{line(K.scopePh, "Select the work")}</option>
            {SCOPES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field c={c} labelKey={K.tonnage} label="Approximate tonnage" name="tonnage">
          <select
            id="field-tonnage"
            name="tonnage"
            className="field"
            value={values.tonnage}
            onChange={(e) => update("tonnage", e.target.value)}
            data-field-ph={K.tonnagePh}
          >
            <option value="">{line(K.tonnagePh, "Not known yet")}</option>
            {TONNAGES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field c={c} labelKey={K.location} label="Project location" name="location" error={errors.location}>
          <input
            id="field-location"
            name="location"
            className="field"
            value={values.location}
            onChange={(e) => update("location", e.target.value)}
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location ? "err-location" : undefined}
            placeholder={line(K.locationPh, "Site city, or the plot name")}
            data-field-ph={K.locationPh}
          />
        </Field>
        <Field c={c} labelKey={K.needed} label="Needed by" name="neededBy" error={errors.neededBy}>
          <input
            id="field-neededBy"
            name="neededBy"
            type="date"
            className="field tnum"
            value={values.neededBy}
            onChange={(e) => update("neededBy", e.target.value)}
            aria-invalid={Boolean(errors.neededBy)}
            aria-describedby={errors.neededBy ? "err-neededBy" : undefined}
            data-field-ph={K.neededPh}
          />
        </Field>
      </div>

      <div className="mt-4">
        <Field c={c} labelKey={K.notes} label="Package notes" name="message" error={errors.message}>
          <textarea
            id="field-message"
            name="message"
            rows={4}
            className="field resize-y"
            value={values.message}
            onChange={(e) => update("message", e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "err-message" : "hint-message"}
            placeholder={line(K.notesPh, "Levels, tonnage, standard, deadlines — whatever is decided.")}
            data-field-ph={K.notesPh}
          />
        </Field>
        <p id="hint-message" className="mt-2 text-xs text-faint">
          <span data-field={K.hintBefore}>
            {line(K.hintBefore, "Drawings can follow by email to")}
          </span>{" "}
          <a className="text-ink-2 underline underline-offset-4 hover:text-accent" href="mailto:drawings@bbsrebar.in">
            drawings@bbsrebar.in
          </a>
          .{" "}
          <span data-field={K.hintAfter}>{line(K.hintAfter, "PDF, DWG or IFC all fine.")}</span>
        </p>
      </div>

      <div className="mt-6 flex flex-col items-start gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-faint">
          <span data-field={K.privacy}>
            {line(K.privacy, "We reply within one working day. No mailing list, no reseller calls.")}
          </span>
        </p>
        <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={status === "submitting"}>
          {status === "submitting" ? (
            <>
              <span
                className="inline-block h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent"
                aria-hidden
              />
              <span data-field={K.sending}>{line(K.sending, "Sending")}</span>
            </>
          ) : (
            <span data-field={K.send}>{line(K.send, "Send enquiry")}</span>
          )}
        </button>
      </div>
    </form>
  );
}

function Field({
  c,
  labelKey,
  label,
  name,
  error,
  required,
  children,
}: {
  c?: Copy;
  labelKey: string;
  label: string;
  name: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`field-${name}`} className="t-label mb-2 flex items-center gap-1.5 text-ink-2">
        <span data-field={labelKey}>{t(c, labelKey, label)}</span>
        {required ? (
          <span className="text-accent" aria-hidden>
            *
          </span>
        ) : (
          <span className="text-faint normal-case tracking-normal">
            <span data-field={K.optional}>{t(c, K.optional, "(optional)")}</span>
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`err-${name}`} className="mt-1.5 text-xs text-alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
