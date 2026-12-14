import Link from "next/link";
import { PageHead, Card, EmptyState } from "@/components/admin/ui";
import { LAND_PATH } from "@/lib/world-map";
import { flag, placeCountry } from "@/lib/visit-world";
import type { Bucket, RangeDays, SessionRow, VisitSummary } from "@/lib/visits";
import { clearVisitHistory } from "@/app/admin/visits-actions";
import { VisitorsLive } from "./visitors-live";

const ACCENT = "#8a4a17";
const INK = "#26221b";
const LINE = "rgba(38,34,27,0.14)";

const num = new Intl.NumberFormat("en-GB");
const day = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

function locationName(row: SessionRow): string {
  if (row.country === "LOCAL") return "This computer";
  if (!row.country) return "Unknown";
  const place = [row.city, row.region].filter(Boolean).join(", ");
  return place ? `${place} · ${row.country}` : row.country;
}

function duration(seconds: number): string {
  if (!seconds) return "—";
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

function ago(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 0) return "now";
  if (diff < 60e3) return "just now";
  if (diff < 36e5) return `${Math.floor(diff / 60e3)} min ago`;
  if (diff < 864e5) return `${Math.floor(diff / 36e5)} h ago`;
  return `${Math.floor(diff / 864e5)} d ago`;
}

function KpiTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="a-card px-4 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-display text-[clamp(1.7rem,4vw,2.4rem)] leading-none text-ink">{value}</p>
      <p className="mt-2 text-[11px] leading-snug text-faint">{note}</p>
    </div>
  );
}

function BarList({ rows, empty, unit }: { rows: Bucket[]; empty: string; unit?: string }) {
  if (!rows.length) return <p className="px-4 py-6 text-[12px] text-muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => (
        <li key={row.key} className="px-4 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[13px] text-ink" title={row.label}>
              {row.label}
            </span>
            <span className="shrink-0 font-mono text-[11px] text-muted">
              {num.format(row.count)}
              {unit ? ` ${unit}` : ""}
            </span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(3, Math.round((row.count / max) * 100))}%`, background: ACCENT, opacity: 0.75 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Trend({ points }: { points: VisitSummary["days"] }) {
  const w = 720;
  const h = 190;
  const padL = 34;
  const padB = 22;
  const padT = 12;
  const innerW = w - padL - 8;
  const innerH = h - padT - padB;
  const max = Math.max(...points.map((p) => Math.max(p.pageviews, p.sessions)), 1);
  const step = innerW / points.length;
  const barW = Math.max(4, step * 0.54);
  const x = (i: number) => padL + step * i + step / 2;
  const y = (v: number) => padT + innerH - (v / max) * innerH;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.sessions).toFixed(1)}`).join(" ");
  const ticks = [...new Set([0, Math.round(max / 2), max])];
  const labelEvery = Math.ceil(points.length / 7);

  return (
    <div className="px-4 pb-4 pt-3">
      <div className="mb-2 flex flex-wrap items-center gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-[1px]" style={{ background: "rgba(138,74,23,0.28)" }} />
          Pageviews
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-[2px] w-4" style={{ background: ACCENT }} />
          Sessions
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="block w-full" role="img" aria-label="Daily pageviews and sessions">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - 4} y1={y(t)} y2={y(t)} stroke={LINE} strokeWidth="0.7" strokeDasharray="3 4" />
            <text x={padL - 6} y={y(t) + 3.5} textAnchor="end" fontFamily="var(--font-plex)" fontSize="9.5" fill="rgba(38,34,27,0.45)">
              {t}
            </text>
          </g>
        ))}
        {points.map((p, i) => (
          <g key={p.day}>
            <rect
              x={x(i) - barW / 2}
              y={y(p.pageviews)}
              width={barW}
              height={Math.max(0, padT + innerH - y(p.pageviews))}
              fill="rgba(138,74,23,0.28)"
            >
              <title>{`${day.format(new Date(`${p.day}T00:00:00Z`))}: ${p.pageviews} pageviews, ${p.sessions} sessions, ${p.visitors} visitors`}</title>
            </rect>
            {p.sessions > 0 ? (
              <circle cx={x(i)} cy={y(p.sessions)} r="2.2" fill={ACCENT}>
                <title>{`${p.sessions} sessions`}</title>
              </circle>
            ) : null}
            {i % labelEvery === 0 || i === points.length - 1 ? (
              <text x={x(i)} y={h - 6} textAnchor="middle" fontFamily="var(--font-plex)" fontSize="9.5" fill="rgba(38,34,27,0.45)">
                {day.format(new Date(`${p.day}T00:00:00Z`))}
              </text>
            ) : null}
          </g>
        ))}
        <path d={line} fill="none" stroke={ACCENT} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function WorldMap({ countries, total }: { countries: Bucket[]; total: number }) {
  const placed = countries
    .map((c) => {
      const at = placeCountry(c.key);
      return at ? { ...at, count: c.count } : null;
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);
  const max = Math.max(...placed.map((p) => p.count), 1);
  const local = countries.find((c) => c.key === "LOCAL")?.count ?? 0;

  return (
    <div>
      <div className="relative border-y border-line bg-[#fbf8f1]">
        <svg viewBox="0 0 720 348" className="block w-full" role="img" aria-label="World map with a marker for every country visitors came from">
          <defs>
            <pattern id="visits-land" width="6.4" height="6.4" patternUnits="userSpaceOnUse">
              <circle cx="1.6" cy="1.6" r="1" fill="rgba(38,34,27,0.22)" />
            </pattern>
          </defs>
          <path d={LAND_PATH} fill="url(#visits-land)" fillRule="evenodd" stroke="rgba(38,34,27,0.08)" strokeWidth="0.6" />
          {placed.map((p) => {
            const r = 3 + 9 * Math.sqrt(p.count / max);
            return (
              <g key={p.code}>
                <circle cx={p.x} cy={p.y} r={r + 4} fill="rgba(138,74,23,0.14)" />
                <circle cx={p.x} cy={p.y} r={r} fill={ACCENT} fillOpacity="0.82" stroke="#fbf8f1" strokeWidth="1.2">
                  <title>{`${p.name}: ${p.count} sessions`}</title>
                </circle>
                <text
                  x={p.x}
                  y={p.y - r - 5}
                  textAnchor="middle"
                  fontFamily="var(--font-plex)"
                  fontSize="10"
                  fontWeight="600"
                  fill={INK}
                  paintOrder="stroke"
                  stroke="#fbf8f1"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                >
                  {p.code}
                </text>
              </g>
            );
          })}
        </svg>
        {placed.length === 0 ? (
          <p className="absolute inset-0 grid place-items-center px-6 text-center text-[12px] text-muted">
            Country markers appear here as soon as visits carry a location.
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[11px] text-muted">
        <span>
          {placed.length} {placed.length === 1 ? "country" : "countries"} · {num.format(total)} sessions
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-2 w-2 rounded-full" style={{ background: ACCENT, opacity: 0.4 }} /> few
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: ACCENT, opacity: 0.82 }} /> many
          </span>
          {local ? <span>{local} from this computer</span> : null}
        </span>
      </div>
    </div>
  );
}

function HourStrip({ hours }: { hours: number[] }) {
  const max = Math.max(...hours, 1);
  const current = new Date().getUTCHours();
  return (
    <div className="px-4 pb-4 pt-3">
      <div className="flex h-16 items-end gap-[3px]">
        {hours.map((n, i) => (
          <div key={i} className="group relative flex-1">
            <div
              className="w-full rounded-t-[1px] transition-colors"
              style={{
                height: `${Math.max(n ? 6 : 2, Math.round((n / max) * 64))}px`,
                background: i === current ? ACCENT : n ? "rgba(138,74,23,0.32)" : LINE,
              }}
              title={`${String(i).padStart(2, "0")}:00 UTC — ${n} pageviews`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[9.5px] text-faint">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>23 UTC</span>
      </div>
    </div>
  );
}

function Split({ rows }: { rows: Bucket[] }) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  if (!total) return <p className="px-4 py-6 text-[12px] text-muted">No visits in this range yet.</p>;
  const tints = ["#8a4a17", "rgba(138,74,23,0.62)", "rgba(138,74,23,0.34)", "rgba(38,34,27,0.2)"];
  return (
    <div className="px-4 py-4">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-line">
        {rows.map((row, i) => (
          <div
            key={row.key}
            style={{ width: `${(row.count / total) * 100}%`, background: tints[i % tints.length] }}
            title={`${row.label}: ${row.count}`}
          />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {rows.map((row, i) => (
          <li key={row.key} className="flex items-center justify-between gap-3 text-[12px]">
            <span className="inline-flex min-w-0 items-center gap-2 text-ink">
              <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: tints[i % tints.length] }} />
              <span className="truncate capitalize">{row.label}</span>
            </span>
            <span className="shrink-0 font-mono text-[11px] text-muted">
              {Math.round((row.count / total) * 100)}% · {num.format(row.count)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SessionRowView({ row, relative = false }: { row: SessionRow; relative?: boolean }) {
  return (
    <tr className="border-t border-line align-top hover:bg-[rgba(138,74,23,0.04)]">
      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted" title={row.startedAt}>
        {relative ? ago(row.lastSeen) : stamp.format(new Date(row.startedAt))}
      </td>
      <td className="px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[12px] text-ink">
          <span aria-hidden>{flag(row.country)}</span>
          <span className="truncate">{locationName(row)}</span>
        </span>
        <p className="mt-0.5 text-[10.5px] text-faint">
          {row.device} · {row.browser} · {row.os}
        </p>
      </td>
      <td className="max-w-[220px] px-4 py-2.5">
        <p className="truncate font-mono text-[11.5px] text-ink" title={row.entryPath}>
          {row.entryPath}
        </p>
        <p className="mt-0.5 truncate text-[10.5px] text-faint">{row.refHost || "direct"}</p>
      </td>
      <td className="whitespace-nowrap px-4 py-2.5 text-[12px] text-ink">
        {row.pages} <span className="text-faint">{row.pages === 1 ? "page" : "pages"}</span>
      </td>
      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted">{duration(row.seconds)}</td>
      <td className="whitespace-nowrap px-4 py-2.5 text-right">
        <Link
          href={`/admin/visitors/session/${row.sessionId}`}
          className="text-[11px] tracking-[0.04em] text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
        >
          Journey →
        </Link>
      </td>
    </tr>
  );
}

export function VisitorsView({
  days,
  summary,
  sessions,
  live,
}: {
  days: RangeDays;
  summary: VisitSummary;
  sessions: SessionRow[];
  live: SessionRow[];
}) {
  const empty = summary.sessions === 0;
  const ranges: { value: string; label: string; href: string }[] = [
    { value: "7", label: "7 days", href: "/admin/visitors/7" },
    { value: "14", label: "14 days", href: "/admin/visitors" },
    { value: "30", label: "30 days", href: "/admin/visitors/30" },
    { value: "90", label: "90 days", href: "/admin/visitors/90" },
  ];

  return (
    <>
      <PageHead
        eyebrow="Desk · 11 Visitors"
        title="Visitors"
        lead="Every session on the public site: where it came from, what it read, how long it stayed and which device it used. IP addresses are hashed and never stored."
        actions={
          <Link href={`/api/admin/visits/export?days=${days}`} className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]">
            Export CSV
          </Link>
        }
      />

      <div className="px-5 py-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {ranges.map((r) => {
              const active = String(days) === r.value;
              return (
                <Link
                  key={r.value}
                  href={r.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-sm border px-3 py-1.5 text-[12px] tracking-[0.04em] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                    active
                      ? "border-accent bg-accent text-[#fbf8f1]"
                      : "border-line text-ink hover:border-[rgba(138,74,23,0.5)] hover:text-accent"
                  }`}
                >
                  {r.label}
                </Link>
              );
            })}
          </div>
          <VisitorsLive />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <KpiTile label="On site now" value={num.format(summary.live)} note="Last 5 minutes" />
          <KpiTile label="Sessions" value={num.format(summary.sessions)} note={`Last ${days} days`} />
          <KpiTile label="Visitors" value={num.format(summary.visitors)} note="Unique browsers" />
          <KpiTile label="Pageviews" value={num.format(summary.pageviews)} note="Pages opened" />
          <KpiTile label="Avg. time" value={duration(summary.avgSeconds)} note="Per session" />
          <KpiTile label="Bounce" value={`${summary.bounce}%`} note="Left after one page" />
        </div>

        {empty ? (
          <div className="mt-4">
            <Card title="No visits recorded yet">
              <EmptyState
                title="Waiting for the first visitor"
                body="The tracker runs on every public page. Open the site in another tab, then come back — sessions, locations, pages and devices appear here within a minute."
                action={{ href: "/", label: "Open the site" }}
              />
            </Card>
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card title={`Pageviews and sessions · last ${days} days`} className="lg:col-span-2">
            <Trend points={summary.days} />
          </Card>
          <Card title="Pageviews by hour · today (UTC)">
            <HourStrip hours={summary.hours} />
            <p className="border-t border-line px-4 py-2.5 text-[11px] text-muted">
              Peak hour:{" "}
              <span className="text-ink">
                {String(summary.hours.indexOf(Math.max(...summary.hours))).padStart(2, "0")}:00 UTC
              </span>
            </p>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card title="Where visitors are" className="lg:col-span-2">
            <WorldMap countries={summary.countries} total={summary.sessions} />
            <div className="grid gap-px border-t border-line bg-line sm:grid-cols-2">
              <div>
                <p className="a-label px-4 pb-1 pt-3">Cities</p>
                <BarList rows={summary.cities} empty="City detail needs a geo lookup — country only for now." />
              </div>
              <div className="border-t border-line sm:border-l sm:border-t-0">
                <p className="a-label px-4 pb-1 pt-3">Countries</p>
                <BarList
                  rows={summary.countries.map((c) => ({
                    ...c,
                    label: c.key === "LOCAL" ? "This computer" : c.key ? `${flag(c.key)} ${c.key}` : "Unknown",
                  }))}
                  empty="No locations yet."
                />
              </div>
            </div>
          </Card>
          <Card title="Device split">
            <Split rows={summary.devices} />
          </Card>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card title="Browsers">
            <BarList rows={summary.browsers} empty="Nothing yet." />
          </Card>
          <Card title="Operating system">
            <BarList rows={summary.systems} empty="Nothing yet." />
          </Card>
          <Card title="Languages">
            <BarList rows={summary.languages} empty="No language reported." />
          </Card>
          <Card title="Campaigns (UTM)">
            <BarList rows={summary.campaigns} empty="No tagged campaigns in this range." />
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="Pages read">
            <BarList rows={summary.pages} empty="No pages recorded yet." unit="views" />
          </Card>
          <Card title="Referrers">
            <BarList rows={summary.referrers} empty="No referrers yet." />
          </Card>
        </div>

        <div className="mt-4">
          <Card title="On site now" aside={<span className="text-[11px] text-muted">Active in the last 30 minutes</span>}>
            {live.length ? (
              <div className="a-scroll relative overflow-x-auto">
                <table className="w-full min-w-[620px] text-left">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      <th className="px-4 py-2 font-semibold">Seen</th>
                      <th className="px-4 py-2 font-semibold">Visitor</th>
                      <th className="px-4 py-2 font-semibold">Reading</th>
                      <th className="px-4 py-2 font-semibold">Pages</th>
                      <th className="px-4 py-2 font-semibold">Time</th>
                      <th className="px-4 py-2"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {live.map((row) => (
                      <SessionRowView key={row.id} row={row} relative />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-4 py-6 text-[12px] text-muted">Nobody on the site right now.</p>
            )}
          </Card>
        </div>

        <div className="mt-4">
          <Card
            title={`Sessions · last ${days} days`}
            aside={<span className="text-[11px] text-muted">Newest first · {sessions.length} shown</span>}
          >
            {sessions.length ? (
              <div className="a-scroll relative overflow-x-auto">
                <table className="w-full min-w-[680px] text-left">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      <th className="px-4 py-2 font-semibold">Started</th>
                      <th className="px-4 py-2 font-semibold">Location</th>
                      <th className="px-4 py-2 font-semibold">Entry</th>
                      <th className="px-4 py-2 font-semibold">Pages</th>
                      <th className="px-4 py-2 font-semibold">Time</th>
                      <th className="px-4 py-2"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((row) => (
                      <SessionRowView key={row.id} row={row} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-4 py-6 text-[12px] text-muted">No sessions in this range.</p>
            )}
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="Entry pages">
            <BarList rows={summary.entries} empty="No entries yet." />
          </Card>
          <Card title="Privacy and retention">
            <div className="space-y-2 px-4 py-4 text-[12px] leading-relaxed text-muted">
              <p>
                Visits are stored in this site&apos;s own database. The IP address is reduced to a salted hash and used
                only to look up a country and city; it is never written in readable form and never leaves the server.
              </p>
              <p>
                Only page paths and the coarse facts the browser reports are kept — no keystrokes, no form values, no
                cookies for advertising. History older than 180 days is deleted automatically.
              </p>
              <details className="pt-2">
                <summary className="cursor-pointer text-[11px] tracking-[0.06em] text-alert">Danger zone</summary>
                <form action={clearVisitHistory} className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    name="confirm"
                    placeholder="Type DELETE"
                    aria-label="Type DELETE to confirm"
                    className="a-input !w-36 !py-1.5 text-[12px]"
                  />
                  <button type="submit" className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px] !text-alert">
                    Erase all visit history
                  </button>
                </form>
              </details>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
