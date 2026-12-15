import { NextResponse } from "next/server";
import { hashIp, requestIp } from "@/lib/visit-geo";
import { pruneOldVisits, recordVisit, type TrackEvent } from "@/lib/visits";

/**
 * The one endpoint a public page talks to. It takes a small JSON body, never
 * returns visitor data, and answers 204 so the beacon stays quiet in console.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENTS: TrackEvent[] = ["view", "beat", "exit"];
const LIMIT = 180;
const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; reset: number }>();

function allowed(key: string): boolean {
  const now = Date.now();
  const row = hits.get(key);
  if (!row || now > row.reset) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  row.count += 1;
  return row.count <= LIMIT;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export async function POST(request: Request) {
  const ip = requestIp(request.headers);
  const key = ip ? hashIp(ip) : "anon";
  if (!allowed(key)) return new NextResponse(null, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const event = text(body.event, 8) as TrackEvent;
  if (!EVENTS.includes(event)) return new NextResponse(null, { status: 400 });

  try {
    await recordVisit(
      {
        event,
        sessionId: text(body.sid, 64),
        visitorId: text(body.vid, 64),
        path: text(body.path, 300),
        title: text(body.title, 160),
        referrer: text(body.ref, 500),
        utm: text(body.utm, 300),
        screen: text(body.screen, 16),
        language: text(body.language, 24),
        timezone: text(body.timezone, 64),
        seconds: Number(body.seconds) || 0,
        total: Number(body.total) || 0,
        scroll: Number(body.scroll) || 0,
      },
      request.headers,
    );
    // Awaited: online the function can stop as soon as it has answered.
    await pruneOldVisits();
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  return new NextResponse(null, { status: 204 });
}
