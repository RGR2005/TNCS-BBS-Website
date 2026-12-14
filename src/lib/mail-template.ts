/**
 * The enquiry email: one template for the subject, the opening paragraph and
 * the sign-off, with tokens filled from the enquiry and the company settings.
 * Pure on purpose — no database — so the admin preview renders exactly what is
 * sent and the same function serves the server.
 */

export type MailTemplate = {
  subject: string;
  intro: string;
  footer: string;
};

export type TemplateEnquiry = {
  reference: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  scope: string;
  tonnage: string;
  location: string;
  neededBy: string;
  message: string;
  createdAt: string;
};

export type TemplateBrand = {
  name: string;
  tagline: string;
  legal: string;
  gst: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  usDesk: string;
};

export type TemplateValues = Record<string, string>;

export const MAIL_TOKENS: Array<{ token: string; label: string; group: "enquiry" | "company" }> = [
  { token: "{reference}", label: "Reference", group: "enquiry" },
  { token: "{name}", label: "Their name", group: "enquiry" },
  { token: "{company}", label: "Their company", group: "enquiry" },
  { token: "{email}", label: "Their email", group: "enquiry" },
  { token: "{phone}", label: "Their phone", group: "enquiry" },
  { token: "{scope}", label: "Scope", group: "enquiry" },
  { token: "{tonnage}", label: "Tonnage", group: "enquiry" },
  { token: "{location}", label: "Project location", group: "enquiry" },
  { token: "{needed_by}", label: "Needed by", group: "enquiry" },
  { token: "{received}", label: "Received (UTC)", group: "enquiry" },
  { token: "{message}", label: "Their message", group: "enquiry" },
  { token: "{site_name}", label: "Company name", group: "company" },
  { token: "{site_tagline}", label: "Tagline", group: "company" },
  { token: "{site_phone}", label: "Company phone", group: "company" },
  { token: "{site_contact}", label: "Phone and email", group: "company" },
  { token: "{site_email}", label: "Company email", group: "company" },
  { token: "{site_address}", label: "Address", group: "company" },
  { token: "{site_web}", label: "Website", group: "company" },
  { token: "{site_gst}", label: "Registration / GSTIN", group: "company" },
  { token: "{admin_link}", label: "Link to the enquiry", group: "company" },
];

export const DEFAULT_TEMPLATE: MailTemplate = {
  subject: "New enquiry {reference} — {scope}",
  intro:
    "A new enquiry came in from the website. Reply to this email to answer {name} directly — the drawing details are below.",
  footer: "{site_name}\n{site_tagline}\n\n{site_contact}\n{site_address}",
};

export function templateValues(
  enquiry: TemplateEnquiry,
  brand: TemplateBrand,
  adminLink = ""
): TemplateValues {
  return {
    reference: enquiry.reference,
    name: enquiry.name,
    company: enquiry.company || "—",
    email: enquiry.email,
    phone: enquiry.phone || "—",
    scope: enquiry.scope,
    tonnage: enquiry.tonnage || "—",
    location: enquiry.location || "—",
    needed_by: enquiry.neededBy || "—",
    received: `${enquiry.createdAt.replace("T", " ").slice(0, 16)} UTC`,
    message: enquiry.message || "(none left)",
    site_name: brand.name,
    site_tagline: brand.tagline,
    site_phone: brand.phone,
    site_contact: [brand.phone, brand.email].filter(Boolean).join(" · "),
    site_email: brand.email,
    site_address: brand.address,
    site_web: brand.website,
    site_gst: brand.gst || brand.legal,
    admin_link: adminLink || "—",
  };
}

/** Fills {tokens}; an unknown token is left standing so the author sees the typo. */
export function fillTemplate(text: string, values: TemplateValues): string {
  return text.replace(/\{\s*([a-zA-Z_]+)\s*\}/g, (match, name: string) => {
    const value = values[name.toLowerCase()];
    return value === undefined ? match : value;
  });
}

export function unknownTokens(text: string): string[] {
  const known = new Set(MAIL_TOKENS.map((entry) => entry.token.slice(1, -1)));
  const found = new Set<string>();
  for (const match of text.matchAll(/\{\s*([a-zA-Z_]+)\s*\}/g)) {
    if (!known.has(match[1].toLowerCase())) found.add(`{${match[1]}}`);
  }
  return [...found];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Keeps the author's line breaks in a paragraph without allowing markup. */
function paragraph(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, "<br>");
}

const INK = "#171a1c";
const BODY = "#33383c";
const FAINT = "#55605f";
const RULE = "#d8d2c6";
const ACCENT = "#b02f16";
const BONE = "#f4f1ea";

export type RenderedEmail = { subject: string; text: string; html: string };

export function renderEnquiryEmail(
  template: MailTemplate,
  enquiry: TemplateEnquiry,
  brand: TemplateBrand,
  adminLink = ""
): RenderedEmail {
  const values = templateValues(enquiry, brand, adminLink);
  const norm = (value: string) => value.replace(/\r\n?/g, "\n");
  const subject = norm(fillTemplate(template.subject, values)).replace(/\s+/g, " ").trim();
  const intro = norm(fillTemplate(template.intro, values)).trim();
  const footer = norm(fillTemplate(template.footer, values)).trim();

  const rows: Array<[string, string]> = [
    ["Reference", values.reference],
    ["Name", values.name],
    ["Company", values.company],
    ["Email", values.email],
    ["Phone", values.phone],
    ["Scope", values.scope],
    ["Tonnage", values.tonnage],
    ["Project location", values.location],
    ["Needed by", values.needed_by],
    ["Received", values.received],
  ];

  const text = [
    subject,
    "",
    intro,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    values.message,
    ...(adminLink ? ["", `Open in the admin: ${adminLink}`] : []),
    "",
    "—",
    footer,
  ].join("\n");

  const detailRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:5px 14px 5px 0;vertical-align:top;color:${FAINT};font:13px/1.5 Arial,Helvetica,sans-serif;white-space:nowrap">${escapeHtml(
          label
        )}</td><td style="padding:5px 0;vertical-align:top;color:${INK};font:13px/1.5 Arial,Helvetica,sans-serif">${escapeHtml(
          value
        )}</td></tr>`
    )
    .join("");

  const html = `<div style="margin:0;padding:0;background:${BONE}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:${BONE}">
  <tr><td style="padding:28px 20px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;max-width:620px;margin:0 auto">
      <tr><td style="padding:0 0 18px">
        <p style="margin:0 0 6px;color:${ACCENT};font:700 11px/1.4 Arial,Helvetica,sans-serif;letter-spacing:.16em;text-transform:uppercase">${escapeHtml(
          values.site_name
        )} · new enquiry</p>
        <h1 style="margin:0;color:${INK};font:700 24px/1.25 Georgia,'Times New Roman',serif">${escapeHtml(
          values.reference
        )} — ${escapeHtml(values.scope)}</h1>
      </td></tr>
      <tr><td style="padding:0 0 20px">
        <p style="margin:0;color:${BODY};font:14px/1.65 Arial,Helvetica,sans-serif">${paragraph(intro)}</p>
      </td></tr>
      <tr><td style="padding:0 0 20px">
        <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;border-top:1px solid ${RULE};border-bottom:1px solid ${RULE}">
          <tr><td style="padding:14px 0"><table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${detailRows}</table></td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:0 0 22px">
        <h2 style="margin:0 0 6px;color:${INK};font:700 13px/1.4 Arial,Helvetica,sans-serif;letter-spacing:.04em;text-transform:uppercase">Message</h2>
        <p style="margin:0;white-space:pre-wrap;color:${BODY};font:14px/1.65 Arial,Helvetica,sans-serif">${paragraph(
          values.message
        )}</p>
      </td></tr>
      ${
        adminLink
          ? `<tr><td style="padding:0 0 22px"><a href="${escapeHtml(
              adminLink
            )}" style="color:${ACCENT};font:13px/1.5 Arial,Helvetica,sans-serif">Open ${escapeHtml(
              values.reference
            )} in the admin →</a></td></tr>`
          : ""
      }
      <tr><td style="padding:18px 0 0;border-top:2px solid ${ACCENT}">
        <p style="margin:0;white-space:pre-wrap;color:${FAINT};font:12.5px/1.7 Arial,Helvetica,sans-serif">${paragraph(
          footer
        )}</p>
      </td></tr>
      <tr><td style="padding:14px 0 0">
        <p style="margin:0;color:#5b6165;font:11px/1.6 Arial,Helvetica,sans-serif">Sent automatically from the ${escapeHtml(
          values.site_name
        )} website. Reply to this email to answer ${escapeHtml(enquiry.name)}.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</div>`;

  return { subject, text, html };
}
