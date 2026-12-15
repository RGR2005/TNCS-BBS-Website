import { NextResponse } from "next/server";
import { renderSample, resolveSample } from "@/lib/sample-render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function notFound(): NextResponse {
  return NextResponse.json({ error: "Sample sheet not found." }, { status: 404 });
}

function headers(name: string): HeadersInit {
  return {
    "Content-Type": "image/webp",
    "Content-Disposition": `inline; filename="${name}"`,
    "Cache-Control": "private, max-age=0, no-store",
    "X-Robots-Tag": "noindex, nofollow, noimageindex",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  const { key } = await params;
  const sample = await resolveSample(key);
  if (!sample) return notFound();
  const body = await renderSample(sample.source, sample.variant);
  if (!body) return notFound();
  return new NextResponse(new Uint8Array(body), { headers: headers(sample.name) });
}
