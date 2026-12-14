import { getDb, logAudit } from "@/lib/db";
import { saveQuote, type QuoteInput } from "@/lib/quote-store";

export const ENQUIRY_STATUSES = ["new", "triage", "quoted", "won", "lost"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const STATUS_LABEL: Record<EnquiryStatus, string> = {
  new: "New",
  triage: "Triage",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
};

export type Enquiry = {
  id: number;
  reference: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  scope: string;
  tonnage: string;
  location: string;
  neededBy: string;
  message: string;
  source: string;
  createdAt: string;
  status: EnquiryStatus;
  priority: "low" | "normal" | "high";
  assignee: string;
  followUpAt: string;
  notifiedAt: string;
  notifyError: string;
  noteCount: number;
};

type Row = Record<string, string | number | null>;

function toEnquiry(row: Row): Enquiry {
  const status = String(row.status ?? "new");
  return {
    id: Number(row.id),
    reference: String(row.reference),
    name: String(row.name),
    company: String(row.company),
    email: String(row.email),
    phone: String(row.phone),
    scope: String(row.scope),
    tonnage: String(row.tonnage),
    location: String(row.location ?? ""),
    neededBy: String(row.needed_by ?? ""),
    message: String(row.message),
    source: String(row.source ?? "website"),
    createdAt: String(row.created_at),
    status: (ENQUIRY_STATUSES as readonly string[]).includes(status)
      ? (status as EnquiryStatus)
      : "new",
    priority: String(row.priority ?? "normal") as Enquiry["priority"],
    assignee: String(row.assignee ?? ""),
    followUpAt: String(row.follow_up_at ?? ""),
    notifiedAt: String(row.notified_at ?? ""),
    notifyError: String(row.notify_error ?? ""),
    noteCount: Number(row.note_count ?? 0),
  };
}

const SELECT = `
  SELECT q.*, (SELECT COUNT(*) FROM enquiry_notes n WHERE n.quote_id = q.id) AS note_count
  FROM quote_requests q`;

export function listEnquiries(filter: { status?: string; q?: string; limit?: number } = {}): Enquiry[] {
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (filter.status && (ENQUIRY_STATUSES as readonly string[]).includes(filter.status)) {
    clauses.push("q.status = ?");
    params.push(filter.status);
  }
  if (filter.q?.trim()) {
    const like = `%${filter.q.trim()}%`;
    clauses.push(
      "(q.name LIKE ? OR q.company LIKE ? OR q.email LIKE ? OR q.phone LIKE ? OR q.location LIKE ? OR q.reference LIKE ?)"
    );
    params.push(like, like, like, like, like, like);
  }

  const where = clauses.length ? ` WHERE ${clauses.join(" AND ")}` : "";
  const limit = Math.min(Math.max(filter.limit ?? 100, 1), 500);
  params.push(limit);

  const rows = getDb()
    .prepare(`${SELECT}${where} ORDER BY q.id DESC LIMIT ?`)
    .all(...params) as Row[];
  return rows.map(toEnquiry);
}

export function getEnquiry(id: number): Enquiry | null {
  const row = getDb().prepare(`${SELECT} WHERE q.id = ?`).get(id) as Row | undefined;
  return row ? toEnquiry(row) : null;
}

export function statusCounts(): Record<EnquiryStatus, number> {
  const rows = getDb()
    .prepare("SELECT status, COUNT(*) AS n FROM quote_requests GROUP BY status")
    .all() as Array<{ status: string; n: number }>;
  const out = { new: 0, triage: 0, quoted: 0, won: 0, lost: 0 } as Record<EnquiryStatus, number>;
  for (const row of rows) {
    if ((ENQUIRY_STATUSES as readonly string[]).includes(row.status)) {
      out[row.status as EnquiryStatus] = Number(row.n);
    }
  }
  return out;
}

export function setEnquiryStatus(
  id: number,
  status: EnquiryStatus,
  actor: string
): void {
  getDb().prepare("UPDATE quote_requests SET status = ? WHERE id = ?").run(status, id);
  logAudit(actor, "enquiry.status", `${id} → ${status}`);
}

export function setEnquiryMeta(
  id: number,
  meta: { priority?: string; assignee?: string; followUpAt?: string },
  actor: string
): void {
  const sets: string[] = [];
  const params: Array<string | number> = [];
  if (meta.priority !== undefined) {
    sets.push("priority = ?");
    params.push(meta.priority);
  }
  if (meta.assignee !== undefined) {
    sets.push("assignee = ?");
    params.push(meta.assignee);
  }
  if (meta.followUpAt !== undefined) {
    sets.push("follow_up_at = ?");
    params.push(meta.followUpAt);
  }
  if (!sets.length) return;
  params.push(id);
  getDb().prepare(`UPDATE quote_requests SET ${sets.join(", ")} WHERE id = ?`).run(...params);
  logAudit(actor, "enquiry.meta", `${id} ${JSON.stringify(meta)}`);
}

export type EnquiryNote = { id: number; author: string; body: string; createdAt: string };

export function listNotes(quoteId: number): EnquiryNote[] {
  const rows = getDb()
    .prepare(
      "SELECT id, author, body, created_at FROM enquiry_notes WHERE quote_id = ? ORDER BY id DESC"
    )
    .all(quoteId) as Row[];
  return rows.map((row) => ({
    id: Number(row.id),
    author: String(row.author),
    body: String(row.body),
    createdAt: String(row.created_at),
  }));
}

export function addNote(quoteId: number, body: string, author: string): void {
  const clean = body.trim();
  getDb()
    .prepare("INSERT INTO enquiry_notes (quote_id, author, body, created_at) VALUES (?, ?, ?, ?)")
    .run(quoteId, author, clean, new Date().toISOString());
  logAudit(author, "enquiry.note", `${quoteId} ${clean.slice(0, 140)}`);
}

export function createEnquiry(input: QuoteInput, actor: string, source = "website") {
  const record = saveQuote(input, source);
  logAudit(actor, "enquiry.create", `${record.id} ${record.reference} from ${source}`);
  return record;
}

export function recordNotification(id: number, actor: string, error: string): void {
  const at = error ? "" : new Date().toISOString();
  getDb()
    .prepare("UPDATE quote_requests SET notified_at = ?, notify_error = ? WHERE id = ?")
    .run(at, error, id);
  logAudit(actor, "enquiry.notify", `${id} ${error ? `failed: ${error}` : "sent"}`);
}

export type EnquiryEvent = { id: number; actor: string; action: string; detail: string; createdAt: string };

/** Status moves, note adds and notification attempts for one enquiry. */
export function listEnquiryEvents(id: number): EnquiryEvent[] {
  const rows = getDb()
    .prepare(
      `SELECT id, actor, action, detail, created_at FROM audit_log
       WHERE action LIKE 'enquiry.%' AND (detail LIKE ? OR detail LIKE ?)
       ORDER BY id DESC LIMIT 40`
    )
    .all(`${id} %`, `${id} →%`) as Row[];
  return rows.map((row) => ({
    id: Number(row.id),
    actor: String(row.actor),
    action: String(row.action),
    detail: String(row.detail),
    createdAt: String(row.created_at),
  }));
}

export function unnotifiedCount(): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n FROM quote_requests WHERE notified_at = '' AND status = 'new'")
    .get() as { n: number } | undefined;
  return Number(row?.n ?? 0);
}

export function overdueFollowUps(): Enquiry[] {
  const now = new Date().toISOString().slice(0, 10);
  const rows = getDb()
    .prepare(
      `${SELECT} WHERE q.follow_up_at <> '' AND q.follow_up_at <= ? AND q.status NOT IN ('won','lost')
       ORDER BY q.follow_up_at ASC LIMIT 5`
    )
    .all(now) as Row[];
  return rows.map(toEnquiry);
}
