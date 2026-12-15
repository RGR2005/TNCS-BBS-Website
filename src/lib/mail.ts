import nodemailer from "nodemailer";
import { getDb, logAudit } from "@/lib/db";
import {
  DEFAULT_TEMPLATE,
  renderEnquiryEmail,
  unknownTokens,
  type MailTemplate,
  type TemplateBrand,
  type TemplateEnquiry,
} from "@/lib/mail-template";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

/**
 * How enquiry notifications leave the building. Two providers share one screen:
 * Resend (an API key) and SMTP (Google's smtp.gmail.com with a 16-character app
 * password, or any other mail host). Values live in the settings table; the
 * server environment is only a fallback for the two Resend secrets.
 */

export type MailProvider = "resend" | "smtp";

export const MAIL_KEYS = {
  enabled: "mail.enabled",
  provider: "mail.provider",
  to: "mail.to",
  cc: "mail.cc",
  from: "mail.from",
  key: "mail.apiKey",
  smtpHost: "mail.smtp.host",
  smtpPort: "mail.smtp.port",
  smtpUser: "mail.smtp.user",
  smtpPass: "mail.smtp.pass",
  lastTest: "mail.lastTest",
  subject: "mail.subject",
  intro: "mail.intro",
  footer: "mail.footer",
} as const;

export const SMTP_DEFAULTS = { host: "smtp.gmail.com", port: 465 } as const;

export type MailSettings = {
  enabled: boolean;
  provider: MailProvider;
  to: string;
  cc: string;
  from: string;
  apiKey: string;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
};

/** What the app actually sends with, after stored values and env fallbacks. */
export type MailConfig = {
  enabled: boolean;
  provider: MailProvider;
  to: string;
  cc: string[];
  from: string;
  keySource: "admin" | "environment" | "none";
  keyHint: string;
  smtp: { host: string; port: number; user: string; passHint: string };
  authReady: boolean;
  ready: boolean;
  problems: string[];
};

/** Why a send failed, kept apart so the screen can name the real cause. */
export type SendKind =
  | "dns-temporary"
  | "dns-unknown-host"
  | "timeout"
  | "refused"
  | "unreachable"
  | "tls"
  | "auth"
  | "rejected"
  | "config"
  | "service";

export type TestResult = { at: string; ok: boolean; detail: string; kind?: SendKind };

const EMAIL_RE = /^[^\s@,]+@[^\s@,]+\.[^\s@,]{2,}$/;
const ADDRESS_RE = /^[^\s<>]+@[^\s<>]+\.[^\s<>]{2,}$/;
const NAMED_ADDRESS_RE = /^[^<>]*<([^\s<>]+@[^\s<>]+\.[^\s<>]{2,})>$/;
const RESEND_ENDPOINT = "https://api.resend.com/emails";
const FALLBACK_FROM = "BBS Enquiries <onboarding@resend.dev>";

/** Several settings rows in one query; a missing key is simply absent from the map. */
async function storedMany(keys: string[]): Promise<Map<string, string>> {
  const rows = (await getDb()
    .prepare(`SELECT key, value FROM settings WHERE key IN (${keys.map(() => "?").join(",")})`)
    .all(...keys)) as Array<{ key: string; value: string }>;
  return new Map(rows.map((row) => [row.key, row.value]));
}

async function stored(key: string): Promise<string | undefined> {
  return (await storedMany([key])).get(key);
}

async function write(key: string, value: string, now: string): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .run(key, value, now);
}

export async function getMailSettings(): Promise<MailSettings> {
  const found = await storedMany([
    MAIL_KEYS.enabled,
    MAIL_KEYS.provider,
    MAIL_KEYS.to,
    MAIL_KEYS.cc,
    MAIL_KEYS.from,
    MAIL_KEYS.key,
    MAIL_KEYS.smtpHost,
    MAIL_KEYS.smtpPort,
    MAIL_KEYS.smtpUser,
    MAIL_KEYS.smtpPass,
  ]);
  return {
    enabled: found.get(MAIL_KEYS.enabled) !== "0",
    provider: found.get(MAIL_KEYS.provider) === "smtp" ? "smtp" : "resend",
    to: found.get(MAIL_KEYS.to) ?? "",
    cc: found.get(MAIL_KEYS.cc) ?? "",
    from: found.get(MAIL_KEYS.from) ?? "",
    apiKey: found.get(MAIL_KEYS.key) ?? "",
    smtpHost: found.get(MAIL_KEYS.smtpHost) ?? "",
    smtpPort: found.get(MAIL_KEYS.smtpPort) ?? "",
    smtpUser: found.get(MAIL_KEYS.smtpUser) ?? "",
    smtpPass: found.get(MAIL_KEYS.smtpPass) ?? "",
  };
}

export function splitAddresses(value: string): string[] {
  return value
    .split(/[,;\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Google shows app passwords in four groups; the server wants them joined. */
export function cleanAppPassword(value: string): string {
  return value.replace(/\s+/g, "");
}

/** A short, safe hint for a saved secret: never the secret itself. */
export function keyHint(key: string): string {
  if (!key) return "";
  const visible = key.length > 8 ? key.slice(-4) : "";
  return `${key.startsWith("re_") ? "re_" : ""}…${visible}`;
}

export async function resolveMail(): Promise<MailConfig> {
  const [site, mail] = await Promise.all([getSettings(), getMailSettings()]);

  const envKey = (process.env.RESEND_API_KEY ?? "").trim();
  const key = mail.apiKey || envKey;
  const to = (mail.to || site.notifyEmail || site.email || "").trim();
  const cc = splitAddresses((mail.cc || "").trim()).filter((address) => address !== to);

  const smtpHost = (mail.smtpHost || SMTP_DEFAULTS.host).trim();
  const smtpPort = Number.parseInt(mail.smtpPort || String(SMTP_DEFAULTS.port), 10) || SMTP_DEFAULTS.port;
  const smtpUser = (mail.smtpUser || "").trim();
  const smtpPass = cleanAppPassword(mail.smtpPass || "");

  const from =
    (mail.from || process.env.ENQUIRY_FROM || "").trim() ||
    (mail.provider === "smtp" && smtpUser ? `${site.name} <${smtpUser}>` : FALLBACK_FROM);

  const authReady = mail.provider === "smtp" ? Boolean(smtpUser && smtpPass) : Boolean(key);

  const problems: string[] = [];
  if (!mail.enabled) problems.push("Email notifications are switched off.");
  if (!to) problems.push("No notification address: set one below, or fill Email in Settings.");
  if (!authReady) {
    problems.push(
      mail.provider === "smtp"
        ? "No SMTP login: fill the Gmail address and its 16-character app password below."
        : "No mail key: paste a Resend API key below, or set RESEND_API_KEY on the server."
    );
  }

  return {
    enabled: mail.enabled,
    provider: mail.provider,
    to,
    cc,
    from,
    keySource: mail.apiKey ? "admin" : envKey ? "environment" : "none",
    keyHint: keyHint(mail.apiKey || envKey),
    smtp: { host: smtpHost, port: smtpPort, user: smtpUser, passHint: keyHint(smtpPass) },
    authReady,
    ready: problems.length === 0,
    problems,
  };
}

export type SaveMailInput = {
  enabled: boolean;
  provider: MailProvider;
  to: string;
  cc: string;
  from: string;
  apiKey: string;
  clearKey: boolean;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  clearSmtpPass: boolean;
};

/** Validates and stores the mail screen; returns a message for the first bad box. */
export async function saveMailSettings(input: SaveMailInput, actor: string): Promise<{ error?: string }> {
  const to = input.to.trim();
  const cc = input.cc.trim();
  const from = input.from.trim();
  const apiKey = input.apiKey.trim();
  const smtpHost = input.smtpHost.trim();
  const smtpPort = input.smtpPort.trim();
  const smtpUser = input.smtpUser.trim();
  const smtpPass = cleanAppPassword(input.smtpPass);

  if (to && !EMAIL_RE.test(to)) return { error: `"${to}" is not a complete email address.` };
  for (const address of splitAddresses(cc)) {
    if (!EMAIL_RE.test(address)) return { error: `"${address}" in CC is not a complete email address.` };
  }
  if (from && !ADDRESS_RE.test(from) && !NAMED_ADDRESS_RE.test(from)) {
    return { error: `"${from}" is not a complete sender address. Use name@domain or Name <name@domain>.` };
  }
  if (apiKey && !/^re_[A-Za-z0-9_-]{8,}$/.test(apiKey)) {
    return { error: "That does not look like a Resend key: they start with re_ and are longer than that." };
  }
  if (smtpHost && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(smtpHost)) {
    return { error: `"${smtpHost}" is not a mail host name. Google's is smtp.gmail.com.` };
  }
  if (smtpPort && !/^\d{2,5}$/.test(smtpPort)) {
    return { error: "The SMTP port has to be a number, usually 465 or 587." };
  }
  if (smtpUser && !EMAIL_RE.test(smtpUser)) {
    return { error: `"${smtpUser}" is not a complete SMTP username. For Google it is the full Gmail address.` };
  }
  if (smtpPass && smtpPass.length < 8) {
    return {
      error: "That app password is too short: Google gives 16 characters. Copy it without the spaces.",
    };
  }

  const now = new Date().toISOString();
  await write(MAIL_KEYS.enabled, input.enabled ? "1" : "0", now);
  await write(MAIL_KEYS.provider, input.provider === "smtp" ? "smtp" : "resend", now);
  await write(MAIL_KEYS.to, to, now);
  await write(MAIL_KEYS.cc, cc, now);
  await write(MAIL_KEYS.from, from, now);
  await write(MAIL_KEYS.smtpHost, smtpHost, now);
  await write(MAIL_KEYS.smtpPort, smtpPort, now);
  await write(MAIL_KEYS.smtpUser, smtpUser, now);
  if (input.clearSmtpPass) await write(MAIL_KEYS.smtpPass, "", now);
  else if (smtpPass) await write(MAIL_KEYS.smtpPass, smtpPass, now);
  if (input.clearKey) await write(MAIL_KEYS.key, "", now);
  else if (apiKey) await write(MAIL_KEYS.key, apiKey, now);

  await logAudit(actor, "mail.settings", `${input.provider} enabled=${input.enabled} to=${to || "(default)"}`);
  return {};
}

export async function getMailTemplate(): Promise<MailTemplate> {
  const found = await storedMany([MAIL_KEYS.subject, MAIL_KEYS.intro, MAIL_KEYS.footer]);
  return {
    subject: found.get(MAIL_KEYS.subject) ?? DEFAULT_TEMPLATE.subject,
    intro: found.get(MAIL_KEYS.intro) ?? DEFAULT_TEMPLATE.intro,
    footer: found.get(MAIL_KEYS.footer) ?? DEFAULT_TEMPLATE.footer,
  };
}

/** Settings sometimes hold a placeholder ("." or "—") where a number is unset. */
function clean(value: string): string {
  const trimmed = (value ?? "").trim();
  return /^[.\-—–_/\\]+$/.test(trimmed) ? "" : trimmed;
}

/** The company block the template's tokens and sign-off read. */
export async function templateBrand(): Promise<TemplateBrand> {
  const site = await getSettings();
  return {
    name: site.name,
    tagline: site.tagline,
    legal: site.legal,
    gst: clean(site.gst),
    phone: clean(site.phone),
    email: site.email,
    website: siteUrl.replace(/^https?:\/\//, ""),
    address: site.address,
    usDesk: site.usDesk,
  };
}

export const TEMPLATE_LIMITS = { subject: 160, intro: 900, footer: 600 } as const;

export async function saveMailTemplate(
  template: MailTemplate,
  actor: string
): Promise<{ error?: string; warning?: string }> {
  const subject = template.subject.replace(/\r\n?/g, "\n").trim();
  const intro = template.intro.replace(/\r\n?/g, "\n").trim();
  const footer = template.footer.replace(/\r\n?/g, "\n").trim();

  if (!subject) return { error: "The subject line cannot be empty." };
  if (subject.length > TEMPLATE_LIMITS.subject) {
    return { error: `Subject: keep it under ${TEMPLATE_LIMITS.subject} characters.` };
  }
  if (!intro) return { error: "The opening paragraph cannot be empty." };
  if (intro.length > TEMPLATE_LIMITS.intro) {
    return { error: `Opening paragraph: keep it under ${TEMPLATE_LIMITS.intro} characters.` };
  }
  if (!footer) return { error: "The sign-off cannot be empty: it is the end of every email." };
  if (footer.length > TEMPLATE_LIMITS.footer) {
    return { error: `Sign-off: keep it under ${TEMPLATE_LIMITS.footer} characters.` };
  }

  const unknown = [...new Set([...unknownTokens(subject), ...unknownTokens(intro), ...unknownTokens(footer)])];
  if (unknown.length) {
    return {
      error: `${unknown.join(", ")} ${unknown.length === 1 ? "is not a token" : "are not tokens"}. Pick one from the list — they fill themselves in per enquiry.`,
    };
  }

  const now = new Date().toISOString();
  await write(MAIL_KEYS.subject, subject, now);
  await write(MAIL_KEYS.intro, intro, now);
  await write(MAIL_KEYS.footer, footer, now);
  await logAudit(actor, "mail.template", subject.slice(0, 80));
  return {};
}

export async function readTestResult(): Promise<TestResult | null> {
  const raw = await stored(MAIL_KEYS.lastTest);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<TestResult>;
    if (typeof parsed.at !== "string" || typeof parsed.detail !== "string") return null;
    return {
      at: parsed.at,
      ok: Boolean(parsed.ok),
      detail: parsed.detail,
      ...(typeof parsed.kind === "string" ? { kind: parsed.kind as SendKind } : {}),
    };
  } catch {
    return null;
  }
}

async function recordTest(result: TestResult, actor: string): Promise<void> {
  await write(MAIL_KEYS.lastTest, JSON.stringify(result), new Date().toISOString());
  await logAudit(
    actor,
    "mail.test",
    result.ok ? "sent" : `failed${result.kind ? ` (${result.kind})` : ""}: ${result.detail}`
  );
}

export type MailMessage = {
  to: string;
  cc?: string[];
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
};

export type SendResult = { ok: boolean; detail: string; kind?: SendKind };

/** True once the chosen provider has what it needs to authenticate. */
export async function mailConfigured(): Promise<boolean> {
  return (await resolveMail()).authReady;
}

const SECRET_IN_TEXT = /(pass(?:word)?|token|api[-_ ]?key|secret)\s*[:=]\s*\S+/gi;

/** The server's own words, flattened and stripped of anything key-shaped. */
function excerpt(value: string): string {
  const flat = value.replace(/\s+/g, " ").replace(SECRET_IN_TEXT, "$1: [hidden]").trim();
  return flat.length > 180 ? `${flat.slice(0, 177)}…` : flat;
}

/**
 * SMTP failures arrive as different things — a failed name lookup, a refused or
 * filtered port, a TLS mismatch, a rejected password — and only the code tells
 * them apart. Each one gets its own sentence, so a DNS failure is never
 * reported as a blocked mail port and a timeout is never reported as a
 * rejection.
 */
function describeSmtpFailure(error: unknown, config: MailConfig): SendResult {
  const candidate = error as { code?: string; response?: string; message?: string } | null;
  const code = candidate?.code ?? "";
  const all = `${code} ${candidate?.message ?? ""} ${candidate?.response ?? ""}`;
  const where = `${config.smtp.host}:${config.smtp.port}`;
  const fail = (kind: SendKind, detail: string): SendResult => ({ ok: false, kind, detail });

  if (code === "EAUTH" || /\b53[45]\b|Invalid login|Username and Password not accepted|BadCredentials/i.test(all)) {
    return fail(
      "auth",
      `Google rejected the login (535 BadCredentials). The address and the password are not a matching pair: use a 16-character App Password generated while 2-Step Verification is on — an ordinary Gmail password is always refused.`
    );
  }

  if (/EAI_AGAIN|EDNS/i.test(all)) {
    return fail(
      "dns-temporary",
      `The name ${config.smtp.host} could not be looked up — this machine's DNS resolver is not answering (EAI_AGAIN, a temporary resolver failure). Nothing was sent to port ${config.smtp.port}, so the port itself is untested. Restore DNS on the host, then send again.`
    );
  }

  if (/ENOTFOUND|EAI_NONAME|EAI_NODATA|NXDOMAIN/i.test(all)) {
    return fail(
      "dns-unknown-host",
      `The host name ${config.smtp.host} does not exist in DNS (ENOTFOUND). Check its spelling — nothing was sent to port ${config.smtp.port}.`
    );
  }

  if (/ECONNREFUSED/i.test(all)) {
    return fail(
      "refused",
      `${config.smtp.host} resolves, but ${where} refused the connection (ECONNREFUSED). The machine is reachable and that port is closed: check the port number, and that the mail server really listens on it.`
    );
  }

  if (/EHOSTUNREACH|ENETUNREACH|EHOSTDOWN|ENETDOWN/i.test(all)) {
    return fail(
      "unreachable",
      `There is no route from this machine to ${where} (network unreachable). The name resolved, so this is routing or egress, not DNS and not the password.`
    );
  }

  if (/wrong version number|EPROTO|SSL routines|CERT_|self.signed|unable to verify|subjectAltName|handshake|TLS|SSL/i.test(all)) {
    const hint =
      config.smtp.port === 465
        ? `Port 465 expects TLS from the first byte (implicit SSL) — if the server wants STARTTLS instead, use port 587.`
        : `Port ${config.smtp.port} expects a plain greeting and then a STARTTLS upgrade — if the server speaks TLS immediately, use port 465.`;
    return fail("tls", `The TLS handshake with ${where} failed: ${hint} Underlying error: ${excerpt(all)}`);
  }

  if (code === "ETIMEDOUT" || /timed ?out|greeting never received|timeout/i.test(all)) {
    return fail(
      "timeout",
      `No answer from ${where} within the connect timeout. A filtered port looks exactly like this (the packets are dropped), which is different from a closed port — that answers at once with ECONNREFUSED. Check the host's outbound firewall for TCP ${config.smtp.port}.`
    );
  }

  if (code === "EENVELOPE") {
    return fail("rejected", `The mail server rejected an address: ${excerpt(all)}`);
  }

  return fail("service", `The mail server refused the message: ${excerpt(all) || "no reason given"}`);
}

async function sendViaResend(message: MailMessage, config: MailConfig): Promise<SendResult> {
  const key = (await getMailSettings()).apiKey || (process.env.RESEND_API_KEY ?? "").trim();
  if (!key) return { ok: false, kind: "config", detail: "No mail key: paste a Resend API key on the Mail screen." };

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.from,
        to: [message.to],
        ...(message.cc?.length ? { cc: message.cc } : {}),
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      const unauthorized = response.status === 401 || response.status === 403;
      return {
        ok: false,
        kind: unauthorized ? "auth" : "rejected",
        detail: unauthorized
          ? `Resend rejected the API key (${response.status}). Make a new key at https://resend.com/api-keys and paste it on the Mail screen.`
          : `The mail service refused it (${response.status}): ${excerpt(payload?.message ?? "no reason given")}`,
      };
    }

    return {
      ok: true,
      detail: `Sent to ${message.to}${message.cc?.length ? ` and ${message.cc.join(", ")}` : ""} through Resend.`,
    };
  } catch (error) {
    const cause = (error as { cause?: { code?: string } })?.cause?.code ?? "";
    const name = error instanceof Error ? error.name : "";
    const reason = error instanceof Error ? error.message : "unknown error";
    if (cause === "EAI_AGAIN") {
      return {
        ok: false,
        kind: "dns-temporary",
        detail: "api.resend.com could not be looked up — this machine's DNS resolver is not answering (EAI_AGAIN). The mail service was never reached; the enquiry is saved.",
      };
    }
    if (cause === "ENOTFOUND") {
      return {
        ok: false,
        kind: "dns-unknown-host",
        detail: "api.resend.com does not resolve from this machine (ENOTFOUND). Check its DNS settings; the mail service was never reached.",
      };
    }
    if (name === "TimeoutError" || name === "AbortError" || /timed out|timeout/i.test(reason)) {
      return {
        ok: false,
        kind: "timeout",
        detail: "Resend did not answer within 10 s. Check the server can reach api.resend.com over HTTPS.",
      };
    }
    return { ok: false, kind: "service", detail: `Could not reach Resend: ${excerpt(reason)}` };
  }
}

async function sendViaSmtp(message: MailMessage, config: MailConfig): Promise<SendResult> {
  const mail = await getMailSettings();
  const pass = cleanAppPassword(mail.smtpPass);
  if (!config.smtp.user || !pass) {
    return { ok: false, kind: "config", detail: "No SMTP login: fill the Gmail address and its app password on the Mail screen." };
  }

  const transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    // 465 is TLS from the first byte; anything else must upgrade with STARTTLS,
    // and requireTLS refuses to fall back to plaintext when it is not offered.
    requireTLS: config.smtp.port !== 465,
    auth: { user: config.smtp.user, pass },
    // Online, the whole request (save + send) must finish inside Netlify's
    // 10-second function limit, so a stuck mail server gives up early.
    connectionTimeout: 4_000,
    greetingTimeout: 4_000,
    socketTimeout: 6_000,
  });

  try {
    const info = await transport.sendMail({
      from: config.from,
      to: message.to,
      ...(message.cc?.length ? { cc: message.cc.join(", ") } : {}),
      ...(message.replyTo ? { replyTo: message.replyTo } : {}),
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return {
      ok: true,
      detail: `Sent to ${message.to} through ${config.smtp.host}${message.cc?.length ? ` and ${message.cc.join(", ")}` : ""} (${info.messageId}).`,
    };
  } catch (error) {
    return describeSmtpFailure(error, config);
  } finally {
    transport.close();
  }
}

/**
 * One entry point for both providers, so the enquiry notification and the test
 * button cannot drift apart. Never throws: callers record the failure text.
 */
export async function sendMail(message: MailMessage): Promise<SendResult> {
  const config = await resolveMail();

  if (!config.enabled) return { ok: false, kind: "config", detail: "Email notifications are switched off on the Mail screen." };
  if (!message.to) return { ok: false, kind: "config", detail: "No notification address: set one on the Mail screen." };
  if (config.provider === "smtp") return sendViaSmtp(message, config);
  return sendViaResend(message, config);
}

/**
 * Sends the saved template with sample data, so the sender, login and mailbox
 * are proven before a real enquiry depends on them.
 */
export async function sendTestMail(actor: string, overrideTo?: string): Promise<SendResult> {
  const config = await resolveMail();
  const to = (overrideTo || "").trim() || config.to;
  if (!to) return { ok: false, kind: "config", detail: "Set a notification address first, then send the test." };

  const sample: TemplateEnquiry = {
    reference: "IFQ-2026-TEST0",
    name: "Sample Client",
    company: "Sample Contractor",
    email: "client@example.com",
    phone: "+91 90000 00000",
    scope: "Bar bending schedules",
    tonnage: "45 tons",
    location: "India",
    neededBy: "Two weeks",
    message:
      "This is a sample enquiry, sent so the notification can be seen exactly as it will arrive — including the sign-off at the end.",
    createdAt: new Date().toISOString(),
  };

  const [template, brand] = await Promise.all([getMailTemplate(), templateBrand()]);
  const rendered = renderEnquiryEmail(template, sample, brand, `${siteUrl}/admin/mail`);

  const result = await sendMail({
    to,
    cc: config.cc,
    subject: `[Test] ${rendered.subject}`,
    text: [
      `Test from the ${brand.name} admin — the sample enquiry, filled by the saved template.`,
      `Provider: ${config.provider === "smtp" ? `${config.smtp.host}:${config.smtp.port}` : "Resend"}`,
      `Sender: ${config.from}`,
      "",
      rendered.text,
    ].join("\n"),
    html: rendered.html,
  });

  await recordTest(
    { at: new Date().toISOString(), ok: result.ok, detail: result.detail, ...(result.kind ? { kind: result.kind } : {}) },
    actor
  );
  return result;
}
