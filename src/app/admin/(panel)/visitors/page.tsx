import { VisitorsView } from "@/components/admin/visitors-view";
import { recentSessions, visitSummary } from "@/lib/visits";

export const metadata = { title: "Visitors" };
export const dynamic = "force-dynamic";

export default async function VisitorsPage() {
  const days = 14 as const;
  const [summary, sessions, live] = await Promise.all([
    visitSummary(days),
    recentSessions(days, 60),
    recentSessions(days, 12, true),
  ]);
  return <VisitorsView days={days} summary={summary} sessions={sessions} live={live} />;
}
