import type { Copy } from "@/lib/content";

export type { Copy };

export type Field = { key: string; text: string; tag: string };
export type Block = { id: string; label: string; fields: Field[] };
export type Device = "phone" | "tablet" | "desktop";
export type FrameState = "loading" | "live" | "error";
export type Status = "idle" | "typing" | "saving" | "saved" | "error" | "published";
export type Filter = "all" | "changed";

/** Everything a write to /api/admin/content hands back. */
export type Snapshot = {
  values?: Copy;
  published?: Copy;
  pending?: number;
  pendingKeys?: string[];
  at?: string;
};

export type Revision = { id: number; value: string; actor: string; at: string };
