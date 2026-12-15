import { cache } from "react";
import { getDb, logAudit } from "@/lib/db";
import { saveFile } from "@/lib/storage";
import {
  BRAND_MIME,
  BRAND_SLOTS,
  DEFAULT_BRAND,
  MAX_BRAND_BYTES,
  type BrandImages,
  type BrandSlot,
} from "@/lib/brand-shared";

export {
  BRAND_MIME,
  BRAND_SLOTS,
  DEFAULT_BRAND,
  MAX_BRAND_BYTES,
  type BrandImages,
  type BrandSlot,
} from "@/lib/brand-shared";

export type BrandAsset = {
  id: number;
  slot: BrandSlot;
  name: string;
  path: string;
  mime: string;
  bytes: number;
  note: string;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
};

type Row = {
  id: number;
  slot: string;
  name: string;
  path: string;
  mime: string;
  bytes: number;
  note: string;
  visible: number;
  sort_order: number;
  created_at: string;
};

function slots(value: string): BrandSlot {
  return value === "primary" || value === "reversed" || value === "mark" ? value : "extra";
}

function toAsset(row: Row): BrandAsset {
  return {
    id: Number(row.id),
    slot: slots(row.slot),
    name: row.name,
    path: row.path,
    mime: row.mime,
    bytes: Number(row.bytes),
    note: row.note,
    visible: Number(row.visible) === 1,
    sortOrder: Number(row.sort_order),
    createdAt: row.created_at,
  };
}

export async function listBrandAssets(): Promise<BrandAsset[]> {
  const rows = (await getDb()
    .prepare("SELECT * FROM brand_assets ORDER BY sort_order ASC, id DESC")
    .all()) as Row[];
  return rows.map(toAsset);
}

/**
 * What the public site should draw. A visible upload wins over the shipped file
 * per slot, and the owner's copper lockup is the default for every slot.
 */
export const getBrand = cache(async (): Promise<{ images: BrandImages; assets: BrandAsset[] }> => {
  const assets = await listBrandAssets();
  const images: BrandImages = { ...DEFAULT_BRAND };
  for (const slot of BRAND_SLOTS) {
    const active = assets.find((asset) => asset.slot === slot.id && asset.visible);
    if (active) images[slot.id] = active.path;
  }
  return { images, assets };
});

export async function saveBrandAsset(input: {
  slot: BrandSlot;
  name: string;
  note: string;
  mime: string;
  bytes: Uint8Array;
  filename: string;
  visible: boolean;
  actor: string;
}): Promise<BrandAsset> {
  const ext = BRAND_MIME[input.mime];
  if (!ext) throw new Error("Upload a PNG, JPEG or WebP image.");
  if (input.bytes.byteLength === 0) throw new Error("That file is empty.");
  if (input.bytes.byteLength > MAX_BRAND_BYTES) throw new Error("Keep brand images under 4 MB.");

  const stem = (input.name || input.filename)
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "brand";
  const path = `/uploads/brand/${stem}-${Date.now().toString(36)}.${ext}`;
  await saveFile(path, input.bytes);

  const now = new Date().toISOString();
  const name = (input.name || input.filename || "Logo").trim().slice(0, 80);
  const result = await getDb()
    .prepare(
      `INSERT INTO brand_assets (slot, name, path, mime, bytes, note, visible, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
    )
    .run(
      input.slot,
      name,
      path,
      input.mime,
      input.bytes.byteLength,
      input.note.trim().slice(0, 200),
      input.visible ? 1 : 0,
      now
    );
  await logAudit(input.actor, "brand.upload", `${input.slot} ${name}`);
  const row = (await getDb()
    .prepare("SELECT * FROM brand_assets WHERE id = ?")
    .get(Number(result.lastInsertRowid))) as Row;
  return toAsset(row);
}

export async function updateBrandAsset(
  id: number,
  patch: { name?: string; note?: string; slot?: BrandSlot; visible?: boolean; sortOrder?: number },
  actor: string
): Promise<void> {
  const current = (await getDb()
    .prepare("SELECT * FROM brand_assets WHERE id = ?")
    .get(id)) as Row | undefined;
  if (!current) throw new Error("That brand asset no longer exists.");
  await getDb()
    .prepare(
      "UPDATE brand_assets SET name = ?, note = ?, slot = ?, visible = ?, sort_order = ? WHERE id = ?"
    )
    .run(
      (patch.name ?? current.name).trim().slice(0, 80) || current.name,
      (patch.note ?? current.note).trim().slice(0, 200),
      patch.slot ?? slots(current.slot),
      (patch.visible ?? Number(current.visible) === 1) ? 1 : 0,
      patch.sortOrder ?? Number(current.sort_order),
      id
    );
  await logAudit(actor, "brand.update", `${current.name} (#${id})`);
}

export async function deleteBrandAsset(id: number, actor: string): Promise<void> {
  const current = (await getDb()
    .prepare("SELECT * FROM brand_assets WHERE id = ?")
    .get(id)) as Row | undefined;
  if (!current) return;
  await getDb().prepare("DELETE FROM brand_assets WHERE id = ?").run(id);
  await logAudit(actor, "brand.delete", `${current.name} (#${id})`);
}
