/**
 * True only for `npm run export`, the static copy for Cloudflare Pages (no
 * server, no admin). next.config.ts sets the variable, so it is inlined into
 * both server and browser code at build time. Safe to import anywhere.
 */
export const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

/**
 * Address of a watermarked sample image. The live server renders it on
 * request through /api/sample; the static export writes it to a .webp file.
 */
export function sampleImageUrl(key: Array<string | number>): string {
  const path = key.join("/");
  return STATIC_EXPORT ? `/sample-files/${path}.webp` : `/api/sample/${path}`;
}
