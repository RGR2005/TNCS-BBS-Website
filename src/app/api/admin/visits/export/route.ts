import { currentUser } from "@/lib/auth";
import { exportVisits, parseRange } from "@/lib/visits";

/** One CSV cell: quotes doubled, newlines flattened, quoted only when needed. */
function cell(value: string): string {
  const text = String(value ?? "").replace(/\r?\n+/g, " ").trim();
  return /[",;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });

  const days = parseRange(new URL(request.url).searchParams.get("days") ?? undefined);
  const [header, ...rows] = await exportVisits(days);
  const lines = [header.join(","), ...rows.map((row) => row.map(cell).join(","))];
  const csv = `\uFEFF${lines.join("\r\n")}\r\n`;
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="bbs-visits-${days}d-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}
