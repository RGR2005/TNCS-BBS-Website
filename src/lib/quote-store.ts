import { getDb } from "@/lib/db";

export type QuoteInput = {
  name: string;
  company: string;
  email: string;
  phone: string;
  scope: string;
  tonnage: string;
  location?: string;
  neededBy?: string;
  message: string;
};

export type QuoteRecord = QuoteInput & {
  id: number;
  reference: string;
  createdAt: string;
};

function connection() {
  return getDb();
}

export async function saveQuote(input: QuoteInput, source = "website"): Promise<QuoteRecord> {
  const store = connection();
  const createdAt = new Date().toISOString();
  const insert = store.prepare(
    `INSERT INTO quote_requests
      (reference, name, company, email, phone, scope, tonnage, location, needed_by, message, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = makeReference();
    try {
      const result = await insert.run(
        reference,
        input.name,
        input.company,
        input.email,
        input.phone,
        input.scope,
        input.tonnage,
        input.location ?? "",
        input.neededBy ?? "",
        input.message,
        source,
        createdAt
      );
      return { ...input, id: Number(result.lastInsertRowid), reference, createdAt };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!message.includes("UNIQUE")) throw error;
    }
  }
  throw new Error("Could not allocate a unique enquiry reference");
}

export async function listQuotes(limit = 50): Promise<QuoteRecord[]> {
  const rows = (await connection()
    .prepare(
      `SELECT id, reference, name, company, email, phone, scope, tonnage, location, needed_by, message, created_at
       FROM quote_requests ORDER BY id DESC LIMIT ?`
    )
    .all(limit)) as Array<Record<string, string | number>>;

  return rows.map((row) => ({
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
    createdAt: String(row.created_at),
  }));
}

function makeReference(): string {
  const year = new Date().getFullYear();
  const body = Array.from({ length: 4 }, () =>
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".charAt(Math.floor(Math.random() * 32))
  ).join("");
  return `IFQ-${year}-${body}`;
}
