import { contentTypeFor, readUpload } from "@/lib/storage";

/**
 * Serves files uploaded from the admin. Files already in public/uploads (on
 * this machine, or shipped with a deploy) are served as static files and never
 * reach this route; online, everything uploaded since the deploy lives in
 * Netlify Blobs and is read here.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const { path } = await params;
  const publicPath = `/uploads/${path.map((part) => decodeURIComponent(part)).join("/")}`;
  const body = await readUpload(publicPath);
  if (!body) return new Response("Not found", { status: 404 });

  const type = contentTypeFor(publicPath);
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Content-Length": String(body.byteLength),
    // Stored names carry a random suffix and are never overwritten.
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };
  // An SVG opened on its own must not run script on the site's origin.
  if (type === "image/svg+xml") headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
  return new Response(new Uint8Array(body), { headers });
}
