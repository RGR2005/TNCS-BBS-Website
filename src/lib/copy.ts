/**
 * Copy helpers shared by server and client components.
 *
 * Every editable line keeps its written text as the fallback and asks the store
 * for an override, so a missing key, a fresh database or a deleted row renders
 * the page exactly as designed instead of an empty space.
 */

export type Copy = Record<string, string>;

export function t(copy: Copy | undefined, key: string, fallback: string): string {
  const value = copy?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
}

/** "home.stats.l1" → "home.stats", the group the editor shows as a block. */
export function blockOf(key: string): string {
  const parts = key.split(".");
  return parts.length > 1 ? `${parts[0]}.${parts[1]}` : parts[0];
}

/** A readable group name from a key when the editor has no hand-written label. */
export function blockLabel(block: string): string {
  return block
    .split(".")
    .map((part) =>
      part
        .replace(/[-_]/g, " ")
        .replace(/\b([a-z])/g, (letter) => letter.toUpperCase())
    )
    .join(" · ");
}
