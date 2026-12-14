import type { EnquiryDraft } from "@/lib/enquiry-form";

/**
 * Sends the enquiry form from the static copy, which has no /api/enquiry.
 *
 * With NEXT_PUBLIC_WEB3FORMS_KEY set at build time, the enquiry is posted to
 * Web3Forms (free), which emails it to the address the key was created for.
 * Without a key, the visitor's email app opens with the enquiry filled in,
 * addressed to the studio email from Settings.
 */

const WEB3FORMS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "";

export type StaticEnquiryResult =
  | { kind: "sent"; reference: string }
  | { kind: "mail-app"; reference: string }
  | { kind: "failed"; message: string };

function makeReference(): string {
  const year = new Date().getFullYear();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const body = Array.from(bytes, (byte) => alphabet.charAt(byte % alphabet.length)).join("");
  return `IFQ-${year}-${body}`;
}

function lines(values: EnquiryDraft, reference: string): string {
  const rows: Array<[string, string]> = [
    ["Reference", reference],
    ["Name", values.name],
    ["Company", values.company],
    ["Email", values.email],
    ["Phone", values.phone],
    ["Scope", values.scope],
    ["Tonnage", values.tonnage],
    ["Location", values.location],
    ["Needed by", values.neededBy],
  ];
  const head = rows
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`)
    .join("\n");
  return values.message.trim() ? `${head}\n\nNotes:\n${values.message.trim()}` : head;
}

export async function sendStaticEnquiry(values: EnquiryDraft, studioEmail: string): Promise<StaticEnquiryResult> {
  const reference = makeReference();
  const subject = `Website enquiry ${reference} — ${values.scope}`;

  if (WEB3FORMS_KEY) {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject,
        from_name: values.name.trim(),
        replyto: values.email.trim(),
        reference,
        name: values.name.trim(),
        company: values.company.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        scope: values.scope,
        tonnage: values.tonnage,
        location: values.location.trim(),
        needed_by: values.neededBy.trim(),
        message: values.message.trim(),
      }),
    });
    const payload: { success?: boolean; message?: string } = await response.json().catch(() => ({}));
    if (response.ok && payload.success) return { kind: "sent", reference };
    return { kind: "failed", message: "" };
  }

  if (!studioEmail.trim()) return { kind: "failed", message: "" };
  const href = `mailto:${studioEmail.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines(values, reference)
  )}`;
  window.location.href = href;
  return { kind: "mail-app", reference };
}
