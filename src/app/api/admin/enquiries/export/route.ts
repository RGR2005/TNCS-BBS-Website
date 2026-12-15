import { currentUser } from "@/lib/auth";
import { listEnquiries, STATUS_LABEL } from "@/lib/enquiries";

/** One CSV cell: quotes doubled, newlines flattened, quoted only when needed. */
function cell(value: string): string {
  const text = String(value ?? "").replace(/\r?\n+/g, " ").trim();
  return /[",;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * The whole enquiry desk as a spreadsheet: one row per enquiry, newest first,
 * written for Excel (BOM + CRLF) so accented text and dates open cleanly.
 */
export async function GET(): Promise<Response> {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });

  const rows = await listEnquiries({ limit: 5000 });
  const header = [
    "Reference",
    "Received",
    "Status",
    "Priority",
    "Name",
    "Company",
    "Email",
    "Phone",
    "Scope",
    "Tonnage",
    "Location",
    "Needed by",
    "Assignee",
    "Follow up",
    "Source",
    "Message",
  ];

  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [
        row.reference,
        row.createdAt,
        STATUS_LABEL[row.status],
        row.priority,
        row.name,
        row.company,
        row.email,
        row.phone,
        row.scope,
        row.tonnage,
        row.location,
        row.neededBy,
        row.assignee,
        row.followUpAt,
        row.source,
        row.message,
      ]
        .map(cell)
        .join(",")
    ),
  ];

  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="bbs-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
