import { NextResponse } from "next/server";
import { checkEnquiry, normalizeEnquiry } from "@/lib/enquiry-form";
import { createEnquiry, getEnquiry } from "@/lib/enquiries";
import { notifyEnquiry } from "@/lib/enquiry-notify";
import { listQuotes } from "@/lib/quote-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Some fields need attention.", fieldErrors: { name: "Send the enquiry as a JSON object." } },
      { status: 422 }
    );
  }

  const draft = normalizeEnquiry(body as Record<string, string>);
  const errors = checkEnquiry(draft);
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: "Some fields need attention.", fieldErrors: errors }, { status: 422 });
  }

  try {
    const record = await createEnquiry(draft, "api", "api");
    const saved = await getEnquiry(record.id);
    if (saved) await notifyEnquiry(saved, "api");
    return NextResponse.json(
      { reference: record.reference, id: record.id, createdAt: record.createdAt },
      { status: 201 }
    );
  } catch (error) {
    console.error("quote save failed", error);
    return NextResponse.json(
      { error: "The enquiry could not be saved. Try again or email the studio." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const token = process.env.QUOTE_ADMIN_TOKEN;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || provided !== token) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const url = new URL(request.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 50) || 50, 200);
  return NextResponse.json({ quotes: await listQuotes(limit) });
}
