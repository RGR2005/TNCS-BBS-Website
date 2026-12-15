// Copied into src/app/sample-files/ by scripts/export-static.mjs for the
// static export only, then removed. Writes each published sample image, with
// the same watermark the live /api/sample route applies, as a .webp file.
import { renderSample, resolveSample, publishedSampleKeys } from "@/lib/sample-render";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams(): Promise<Array<{ key: string[] }>> {
  return (await publishedSampleKeys()).map((key) => {
    const last = key.length - 1;
    return { key: [...key.slice(0, last), `${key[last]}.webp`] };
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<Response> {
  const { key } = await params;
  const last = key.length - 1;
  const sample = await resolveSample([...key.slice(0, last), key[last].replace(/\.webp$/, "")]);
  const body = sample ? await renderSample(sample.source, sample.variant) : null;
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp" } });
}
