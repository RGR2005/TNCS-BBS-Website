import { VisitorsView } from "@/components/admin/visitors-view";
import { recentSessions, visitSummary } from "@/lib/visits";

export const metadata = { title: "Visitors" };
export const dynamic = "force-dynamic";

export default function VisitorsPage() {
  const days = 14 as const;
  return (
    <VisitorsView
      days={days}
      summary={visitSummary(days)}
      sessions={recentSessions(days, 60)}
      live={recentSessions(days, 12, true)}
    />
  );
}
