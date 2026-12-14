import { notFound } from "next/navigation";
import { VisitorsView } from "@/components/admin/visitors-view";
import { parseRange, RANGES, recentSessions, visitSummary } from "@/lib/visits";

export const metadata = { title: "Visitors" };
export const dynamic = "force-dynamic";

const VALID = new Set(RANGES.filter((n) => n !== 14).map(String));

export default async function VisitorsRangePage({ params }: { params: Promise<{ range: string }> }) {
  const { range } = await params;
  if (!VALID.has(range)) notFound();
  const days = parseRange(range);
  return (
    <VisitorsView
      days={days}
      summary={visitSummary(days)}
      sessions={recentSessions(days, 60)}
      live={recentSessions(days, 12, true)}
    />
  );
}
