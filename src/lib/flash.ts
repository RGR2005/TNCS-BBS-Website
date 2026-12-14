import { cookies } from "next/headers";

/**
 * One-shot status line for admin screens. The preview host answers any URL
 * carrying a query string with a 404, so confirmations cannot ride on
 * ?saved=1 redirects; they travel in a short-lived cookie instead.
 */
export type Flash = { kind: "ok" | "note" | "error"; text: string };

const NAME = "bbs_flash";
const FRESH_MS = 90_000;

export async function setFlash(flash: Flash): Promise<void> {
  const jar = await cookies();
  jar.set(NAME, JSON.stringify({ ...flash, at: Date.now() }), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 120,
  });
}

export async function readFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(NAME)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Flash & { at?: number };
    if (!parsed.at || Date.now() - parsed.at > FRESH_MS) return null;
    if (typeof parsed.text !== "string" || !parsed.text) return null;
    const kind = parsed.kind === "error" || parsed.kind === "note" ? parsed.kind : "ok";
    return { kind, text: parsed.text };
  } catch {
    return null;
  }
}
