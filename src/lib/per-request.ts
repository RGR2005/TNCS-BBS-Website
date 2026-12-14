import { connection } from "next/server";
import { STATIC_EXPORT } from "@/lib/static-mode";

/**
 * On the live server, renders the page on every request so admin edits show
 * at once. In the static export the page is rendered once at build time.
 */
export async function perRequest(): Promise<void> {
  if (!STATIC_EXPORT) await connection();
}

/** The `?edit=` flag for the admin preview. The static export has no admin, so none. */
export async function editFlag(searchParams: Promise<{ edit?: string }>): Promise<string | undefined> {
  if (STATIC_EXPORT) return undefined;
  return (await searchParams).edit;
}
