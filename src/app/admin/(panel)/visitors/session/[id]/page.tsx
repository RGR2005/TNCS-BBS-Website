import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, Card } from "@/components/admin/ui";
import { flag } from "@/lib/visit-world";
import { sessionDetail, visitorSessions } from "@/lib/visits";

export const metadata = { title: "Visit journey" };
export const dynamic = "force-dynamic";

const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "UTC",
});

function seconds(value: number): string {
  if (!value) return "—";
  if (value < 60) return `${value}s`;
  const m = Math.floor(value / 60);
  const s = value % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

function where(country: string, city: string, region: string): string {
  if (country === "LOCAL") return "This computer";
  if (!country) return "Unknown location";
  const place = [city, region].filter(Boolean).join(", ");
  return place ? `${place} · ${country}` : country;
}

export default async function VisitSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await sessionDetail(id);
  if (!detail) notFound();
  const { session, pages } = detail;
  const history = await visitorSessions(session.visitorId, 8);

  return (
    <>
      <PageHead
        eyebrow="Desk · 11 Visitors"
        title="Visit journey"
        lead={`One browser session, page by page. Started ${stamp.format(new Date(session.startedAt))} UTC.`}
        actions={
          <Link href="/admin/visitors" className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]">
            ← All visitors
          </Link>
        }
      />

      <div className="px-5 py-5 sm:px-8 lg:px-10">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Session" className="lg:col-span-2">
            <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3">
              {[
                ["Location", `${flag(session.country)} ${where(session.country, session.city, session.region)}`.trim()],
                ["Device", session.device],
                ["Browser", `${session.browser} · ${session.os}`],
                ["Screen", session.screen || "—"],
                ["Language", session.language || "—"],
                ["Time zone", session.timezone || "—"],
                ["Pages", String(session.pages)],
                ["Time on site", seconds(session.seconds)],
                ["Deepest scroll", session.scroll ? `${session.scroll}%` : "—"],
                ["Entry", session.entryPath],
                ["Exit", session.exitPath],
                ["Referrer", session.refHost || "Direct / none"],
              ].map(([label, value]) => (
                <div key={label} className="bg-surface px-4 py-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</dt>
                  <dd className="mt-1 truncate text-[13px] text-ink" title={value}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            {session.utmSource ? (
              <p className="border-t border-line px-4 py-3 text-[12px] text-muted">
                Campaign:{" "}
                <span className="text-ink">
                  {session.utmSource}
                  {session.utmMedium ? ` · ${session.utmMedium}` : ""}
                  {session.utmCampaign ? ` · ${session.utmCampaign}` : ""}
                </span>
              </p>
            ) : null}
          </Card>

          <Card title="Same browser, other visits">
            {history.length > 1 ? (
              <ul className="divide-y divide-line">
                {history
                  .filter((row) => row.sessionId !== session.sessionId)
                  .map((row) => (
                    <li key={row.sessionId} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] text-ink">{stamp.format(new Date(row.startedAt))}</p>
                        <p className="truncate text-[10.5px] text-faint">
                          {row.entryPath} · {row.pages} {row.pages === 1 ? "page" : "pages"} · {seconds(row.seconds)}
                        </p>
                      </div>
                      <Link
                        href={`/admin/visitors/session/${row.sessionId}`}
                        className="shrink-0 text-[11px] text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                      >
                        Open
                      </Link>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="px-4 py-6 text-[12px] text-muted">First visit from this browser.</p>
            )}
            <p className="border-t border-line px-4 py-2.5 text-[10.5px] text-faint">
              Identified by a random id in the visitor&apos;s browser, not by IP.
            </p>
          </Card>
        </div>

        <div className="mt-4">
          <Card title={`Pages in this session · ${pages.length}`}>
            {pages.length ? (
              <ol className="relative">
                {pages.map((page, index) => (
                  <li key={`${page.path}-${page.enteredAt}`} className="flex gap-4 border-t border-line px-4 py-3 first:border-t-0">
                    <div className="flex w-8 shrink-0 flex-col items-center">
                      <span className="grid h-6 w-6 place-items-center rounded-full border border-line bg-surface text-[10px] font-semibold text-ink">
                        {index + 1}
                      </span>
                      {index < pages.length - 1 ? <span className="mt-1 h-full min-h-4 w-px flex-1 bg-line" aria-hidden /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="truncate font-mono text-[12.5px] text-ink">{page.path}</p>
                        <p className="shrink-0 font-mono text-[10.5px] text-muted">
                          {stamp.format(new Date(page.enteredAt))} · {seconds(page.seconds)}
                        </p>
                      </div>
                      {page.title ? <p className="truncate text-[11px] text-faint">{page.title}</p> : null}
                      {page.scroll ? (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1 w-32 overflow-hidden rounded-full bg-line">
                            <div className="h-full rounded-full bg-accent/70" style={{ width: `${page.scroll}%` }} />
                          </div>
                          <span className="text-[10px] text-faint">read to {page.scroll}%</span>
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="px-4 py-6 text-[12px] text-muted">No pages recorded for this session.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
