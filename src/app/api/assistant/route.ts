import { NextResponse } from "next/server";
import { answerQuestion } from "@/lib/assistant";
import { siteProfile } from "@/lib/settings";

export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();
const WINDOW = 60_000;
const LIMIT = 20;

function allowed(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < WINDOW);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 500) hits.clear();
  return true;
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a question in the request body." }, { status: 400 });
  }

  const message =
    body && typeof body === "object" && "message" in body && typeof body.message === "string"
      ? body.message.trim()
      : "";

  if (!message) {
    return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  }
  if (message.length > 500) {
    return NextResponse.json({ error: "Keep the question under 500 characters." }, { status: 400 });
  }

  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(key)) {
    return NextResponse.json(
      { error: "Too many questions in a minute. Give it a moment, or use the enquiry form." },
      { status: 429 }
    );
  }

  const profile = await siteProfile();
  const reply = answerQuestion(message, { email: profile.email, phone: profile.phone });

  return NextResponse.json(reply, {
    headers: { "Cache-Control": "no-store" },
  });
}
