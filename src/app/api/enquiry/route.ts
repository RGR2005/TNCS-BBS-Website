import { NextResponse } from "next/server";
import { checkEnquiry, normalizeEnquiry } from "@/lib/enquiry-form";
import { createEnquiry, getEnquiry } from "@/lib/enquiries";
import { notifyEnquiry } from "@/lib/enquiry-notify";
import { getControl, siteIsLive } from "@/lib/control";

/** The website form posts here; the enquiry is saved before any mail is tried. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 12;
// Work from this machine is the operator using the site, not an anonymous
// visitor, so it gets room; the public limit above still guards the form.
const MAX_PER_WINDOW_LOCAL = 200;
const recent = new Map<string, number[]>();

function isLoopback(key: string): boolean {
  return (
    key === "local" ||
    key === "::1" ||
    key === "127.0.0.1" ||
    key.startsWith("127.") ||
    key.startsWith("::ffff:127.")
  );
}

function hitsFor(key: string): number[] {
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  recent.set(key, hits);
  return hits;
}

/** Minutes until this connection may send again; 0 when it may send now. */
function waitFor(key: string): number {
  const hits = hitsFor(key);
  if (hits.length < (isLoopback(key) ? MAX_PER_WINDOW_LOCAL : MAX_PER_WINDOW)) return 0;
  return Math.max(1, Math.ceil((WINDOW_MS - (Date.now() - hits[0])) / 60000));
}

/** Only stored enquiries count: a visitor fixing a typo is not an abuser. */
function countSave(key: string): void {
  const hits = hitsFor(key);
  hits.push(Date.now());
  recent.set(key, hits);
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  // With the site in maintenance or frozen, the desk is shut: no new enquiries
  // are accepted, and the form sees a clear "closed" answer, not a crash.
  const control = await getControl();
  if (!siteIsLive(control) || !control.features.enquiries) {
    return NextResponse.json(
      {
        error:
          "The enquiry desk is closed for now. Please write to us by email and we will reply as soon as it is back.",
        closed: true,
      },
      { status: 503, headers: { "retry-after": "3600" } }
    );
  }

  const key = clientKey(request);
  const wait = waitFor(key);
  if (wait) {
    return NextResponse.json(
      {
        error: `That is several enquiries in a short time. Please try again in ${wait} minute${
          wait === 1 ? "" : "s"
        }.`,
        retryAfter: wait,
      },
      { status: 429, headers: { "retry-after": String(wait * 60) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send the enquiry as JSON." }, { status: 400 });
  }

  const draft = normalizeEnquiry((body ?? {}) as Record<string, string>);
  const errors = checkEnquiry(draft);
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: "Some fields need attention.", fieldErrors: errors }, { status: 422 });
  }

  const record = await createEnquiry(draft, "website form", "website");
  countSave(key);
  const saved = await getEnquiry(record.id);
  const delivery = saved ? await notifyEnquiry(saved, "website form") : { ok: false, detail: "" };

  return NextResponse.json(
    {
      reference: record.reference,
      id: record.id,
      notified: delivery.ok,
      // The enquiry is stored either way; the site never reports a mail failure
      // as a lost enquiry, the admin shows the reason instead.
      notice: delivery.ok ? "" : delivery.detail,
    },
    { status: 201 }
  );
}
