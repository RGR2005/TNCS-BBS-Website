import { getDb, type Db } from "@/lib/db";
import {
  hashIp,
  readAgent,
  readReferrer,
  requestIp,
  resolveLocation,
} from "@/lib/visit-geo";

/**
 * First-party visit recording and the queries the desk's Visitors screen reads.
 *
 * One row per session in `visits`, one row per page in `visit_pages`. Nothing
 * here waits on the network except the optional geo lookup, and that failure is
 * swallowed: a visit is always recorded, an unresolvable location is simply
 * blank.
 */

export type TrackEvent = "view" | "beat" | "exit";

export type TrackInput = {
  event: TrackEvent;
  sessionId: string;
  visitorId: string;
  path: string;
  title?: string;
  referrer?: string;
  utm?: string;
  screen?: string;
  language?: string;
  timezone?: string;
  seconds?: number;
  total?: number;
  scroll?: number;
};

const KEEP_DAYS = 180;

function nowIso(): string {
  return new Date().toISOString();
}

function clampInt(value: unknown, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(Math.round(n), max);
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanPath(path: string): string {
  let p = path || "/";
  if (!p.startsWith("/")) p = `/${p}`;
  return p.slice(0, 300);
}

export async function recordVisit(input: TrackInput, headers: Headers): Promise<void> {
  const ua = headers.get("user-agent") || "";
  const agent = readAgent(ua);
  if (agent.bot) return;

  const db = getDb();
  const sessionId = cleanText(input.sessionId, 64);
  const visitorId = cleanText(input.visitorId, 64);
  if (!sessionId || !visitorId) return;

  const path = cleanPath(input.path);
  const at = nowIso();
  const known = (await db
    .prepare("SELECT session_id, started_at, pages FROM visits WHERE session_id = ?")
    .get(sessionId)) as { session_id: string; started_at: string; pages: number } | undefined;

  if (input.event === "view") {
    const title = cleanText(input.title, 160);

    if (!known) {
      const ip = requestIp(headers);
      const ipHash = ip ? hashIp(ip) : "";
      const location = ipHash ? await resolveLocation(ip, ipHash, headers) : { country: "", region: "", city: "" };
      const ref = readReferrer(cleanText(input.referrer, 500));
      try {
        const utm = new URLSearchParams(cleanText(input.utm, 300).replace(/^\?/, ""));
        if (utm.get("utm_source")) {
          ref.utmSource = utm.get("utm_source")!.slice(0, 80);
          ref.utmMedium = (utm.get("utm_medium") || "").slice(0, 80);
          ref.utmCampaign = (utm.get("utm_campaign") || "").slice(0, 120);
        }
      } catch {
        /* a malformed query string just leaves the referrer's own tags */
      }
      await db
        .prepare(
          `INSERT INTO visits (session_id, visitor_id, started_at, last_seen, entry_path, exit_path,
             pages, seconds, scroll, referrer, ref_host, utm_source, utm_medium, utm_campaign,
             country, region, city, device, browser, os, language, timezone, screen, ip_hash, ua)
           VALUES (?, ?, ?, ?, ?, ?, 1, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(session_id) DO NOTHING`,
        )
        .run(
          sessionId,
          visitorId,
          at,
          at,
          path,
          path,
          ref.referrer,
          ref.refHost,
          ref.utmSource,
          ref.utmMedium,
          ref.utmCampaign,
          location.country,
          location.region,
          location.city,
          agent.device,
          agent.browser,
          agent.os,
          cleanText(input.language, 24),
          cleanText(input.timezone, 64),
          cleanText(input.screen, 16),
          ipHash,
          ua.slice(0, 300),
        );
    } else {
      await db
        .prepare(
          `UPDATE visits SET pages = pages + 1, last_seen = ?, exit_path = ?, visitor_id = ? WHERE session_id = ?`,
        )
        .run(at, path, visitorId, sessionId);
    }

    const lastPage = (await db
      .prepare("SELECT id, path FROM visit_pages WHERE session_id = ? ORDER BY id DESC LIMIT 1")
      .get(sessionId)) as { id: number; path: string } | undefined;
    if (!lastPage || lastPage.path !== path) {
      await db
        .prepare("INSERT INTO visit_pages (session_id, path, title, entered_at) VALUES (?, ?, ?, ?)")
        .run(sessionId, path, title, at);
    }
    return;
  }

  if (!known) return;
  const seconds = clampInt(input.seconds, 86400);
  const total = Math.max(seconds, clampInt(input.total, 86400));
  const scroll = Math.min(100, clampInt(input.scroll, 100));
  await db
    .prepare(
      `UPDATE visits SET last_seen = ?, seconds = MAX(seconds, ?), scroll = MAX(scroll, ?) WHERE session_id = ?`,
    )
    .run(at, total, scroll, sessionId);
  const lastPage = (await db
    .prepare("SELECT id FROM visit_pages WHERE session_id = ? ORDER BY id DESC LIMIT 1")
    .get(sessionId)) as { id: number } | undefined;
  if (lastPage) {
    await db
      .prepare("UPDATE visit_pages SET seconds = MAX(seconds, ?), scroll = MAX(scroll, ?) WHERE id = ?")
      .run(seconds, scroll, lastPage.id);
  }
}

let lastPrune = 0;

/** Drops old visits at most once an hour, on the write path. Never throws. */
export async function pruneOldVisits(): Promise<void> {
  const now = Date.now();
  if (now - lastPrune < 36e5) return;
  lastPrune = now;
  const cutoff = new Date(now - KEEP_DAYS * 864e5).toISOString();
  try {
    const db = getDb();
    await db
      .prepare("DELETE FROM visit_pages WHERE session_id IN (SELECT session_id FROM visits WHERE started_at < ?)")
      .run(cutoff);
    await db.prepare("DELETE FROM visits WHERE started_at < ?").run(cutoff);
  } catch {
    /* a prune must never fail a visit */
  }
}

/* ---------------------------------------------------------------- analytics */

export type Bucket = { key: string; label: string; count: number; extra?: number };
export type DayPoint = { day: string; sessions: number; pageviews: number; visitors: number };

export type VisitSummary = {
  sessions: number;
  visitors: number;
  pageviews: number;
  avgSeconds: number;
  bounce: number;
  live: number;
  days: DayPoint[];
  hours: number[];
  countries: Bucket[];
  cities: Bucket[];
  devices: Bucket[];
  browsers: Bucket[];
  systems: Bucket[];
  languages: Bucket[];
  pages: Bucket[];
  entries: Bucket[];
  referrers: Bucket[];
  campaigns: Bucket[];
};

export type SessionRow = {
  id: number;
  sessionId: string;
  visitorId: string;
  startedAt: string;
  lastSeen: string;
  entryPath: string;
  exitPath: string;
  pages: number;
  seconds: number;
  scroll: number;
  refHost: string;
  country: string;
  region: string;
  city: string;
  device: string;
  browser: string;
  os: string;
  language: string;
  timezone: string;
  screen: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
};

export type PageRow = {
  path: string;
  title: string;
  enteredAt: string;
  seconds: number;
  scroll: number;
};

export const RANGES = [7, 14, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];

export function parseRange(value?: string): RangeDays {
  const n = Number(value);
  return (RANGES as readonly number[]).includes(n) ? (n as RangeDays) : 14;
}

function sinceIso(days: number): string {
  const d = new Date(Date.now() - days * 864e5);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

async function group(db: Db, sql: string, params: (string | number)[] = []): Promise<Bucket[]> {
  return ((await db.prepare(sql).all(...params)) as { key: string | null; count: number; extra?: number }[])
    .filter((row) => (row.key ?? "") !== "")
    .map((row) => ({
      key: String(row.key),
      label: String(row.key),
      count: Number(row.count),
      extra: row.extra === null || row.extra === undefined ? undefined : Number(row.extra),
    }));
}

export async function visitSummary(days: RangeDays): Promise<VisitSummary> {
  const db = getDb();
  const since = sinceIso(days);
  const liveSince = new Date(Date.now() - 5 * 60e3).toISOString();
  const today = new Date().toISOString().slice(0, 10);

  // Independent reads, sent together: online each one is a network round trip.
  const [
    totals,
    liveRow,
    daily,
    hourRows,
    countries,
    cities,
    devices,
    browsers,
    systems,
    languages,
    pages,
    entries,
    referrers,
    campaigns,
  ] = await Promise.all([
    db
      .prepare(
        `SELECT COUNT(*) AS sessions, COUNT(DISTINCT visitor_id) AS visitors, COALESCE(SUM(pages), 0) AS pageviews,
                COALESCE(AVG(NULLIF(seconds, 0)), 0) AS avg_seconds,
                COALESCE(SUM(CASE WHEN pages <= 1 THEN 1 ELSE 0 END), 0) AS bounced
         FROM visits WHERE started_at >= ?`,
      )
      .get(since) as Promise<{ sessions: number; visitors: number; pageviews: number; avg_seconds: number; bounced: number }>,
    db.prepare("SELECT COUNT(*) AS n FROM visits WHERE last_seen >= ?").get(liveSince) as Promise<{ n: number }>,
    db
      .prepare(
        `SELECT substr(started_at, 1, 10) AS day, COUNT(*) AS sessions,
                COALESCE(SUM(pages), 0) AS pageviews, COUNT(DISTINCT visitor_id) AS visitors
         FROM visits WHERE started_at >= ? GROUP BY day`,
      )
      .all(since) as Promise<{ day: string; sessions: number; pageviews: number; visitors: number }[]>,
    db
      .prepare(
        `SELECT CAST(substr(entered_at, 12, 2) AS INTEGER) AS hour, COUNT(*) AS n
         FROM visit_pages WHERE substr(entered_at, 1, 10) = ? GROUP BY hour`,
      )
      .all(today) as Promise<{ hour: number; n: number }[]>,
    group(
      db,
      `SELECT country AS key, COUNT(*) AS count FROM visits WHERE started_at >= ? GROUP BY country ORDER BY count DESC LIMIT 12`,
      [since],
    ),
    group(
      db,
      `SELECT city || CASE WHEN region <> '' THEN ', ' || region ELSE '' END || CASE WHEN country <> '' THEN ' · ' || country ELSE '' END AS key,
              COUNT(*) AS count
       FROM visits WHERE started_at >= ? AND city <> '' GROUP BY city, region, country ORDER BY count DESC LIMIT 10`,
      [since],
    ),
    group(
      db,
      "SELECT device AS key, COUNT(*) AS count FROM visits WHERE started_at >= ? GROUP BY device ORDER BY count DESC",
      [since],
    ),
    group(
      db,
      "SELECT browser AS key, COUNT(*) AS count FROM visits WHERE started_at >= ? GROUP BY browser ORDER BY count DESC LIMIT 8",
      [since],
    ),
    group(
      db,
      "SELECT os AS key, COUNT(*) AS count FROM visits WHERE started_at >= ? GROUP BY os ORDER BY count DESC LIMIT 8",
      [since],
    ),
    group(
      db,
      "SELECT language AS key, COUNT(*) AS count FROM visits WHERE started_at >= ? AND language <> '' GROUP BY language ORDER BY count DESC LIMIT 8",
      [since],
    ),
    group(
      db,
      `SELECT path AS key, COUNT(*) AS count, CAST(AVG(NULLIF(seconds, 0)) AS INTEGER) AS extra
       FROM visit_pages WHERE entered_at >= ? GROUP BY path ORDER BY count DESC LIMIT 12`,
      [since],
    ),
    group(
      db,
      "SELECT entry_path AS key, COUNT(*) AS count FROM visits WHERE started_at >= ? GROUP BY entry_path ORDER BY count DESC LIMIT 8",
      [since],
    ),
    group(
      db,
      `SELECT CASE WHEN ref_host = '' THEN 'Direct / none' ELSE ref_host END AS key, COUNT(*) AS count
       FROM visits WHERE started_at >= ? GROUP BY key ORDER BY count DESC LIMIT 10`,
      [since],
    ),
    group(
      db,
      `SELECT utm_source || CASE WHEN utm_campaign <> '' THEN ' / ' || utm_campaign ELSE '' END AS key,
              COUNT(*) AS count
       FROM visits WHERE started_at >= ? AND utm_source <> '' GROUP BY utm_source, utm_campaign ORDER BY count DESC LIMIT 8`,
      [since],
    ),
  ]);

  const byDay = new Map(daily.map((d) => [d.day, d]));
  const points: DayPoint[] = [];
  const start = new Date(since);
  for (let i = 0; i < days; i += 1) {
    const d = new Date(start.getTime() + i * 864e5);
    const key = d.toISOString().slice(0, 10);
    const row = byDay.get(key);
    points.push({
      day: key,
      sessions: Number(row?.sessions ?? 0),
      pageviews: Number(row?.pageviews ?? 0),
      visitors: Number(row?.visitors ?? 0),
    });
  }

  const hours = Array.from({ length: 24 }, (_, h) => Number(hourRows.find((r) => Number(r.hour) === h)?.n ?? 0));
  const sessions = Number(totals.sessions);

  return {
    sessions,
    visitors: Number(totals.visitors),
    pageviews: Number(totals.pageviews),
    avgSeconds: Math.round(Number(totals.avg_seconds)),
    bounce: sessions ? Math.round((Number(totals.bounced) / sessions) * 100) : 0,
    live: Number(liveRow.n),
    days: points,
    hours,
    countries,
    cities,
    devices,
    browsers,
    systems,
    languages,
    pages,
    entries,
    referrers,
    campaigns,
  };
}

function sessionFromRow(row: Record<string, unknown>): SessionRow {
  return {
    id: Number(row.id),
    sessionId: String(row.session_id),
    visitorId: String(row.visitor_id),
    startedAt: String(row.started_at),
    lastSeen: String(row.last_seen),
    entryPath: String(row.entry_path),
    exitPath: String(row.exit_path),
    pages: Number(row.pages),
    seconds: Number(row.seconds),
    scroll: Number(row.scroll),
    refHost: String(row.ref_host),
    country: String(row.country),
    region: String(row.region),
    city: String(row.city),
    device: String(row.device),
    browser: String(row.browser),
    os: String(row.os),
    language: String(row.language),
    timezone: String(row.timezone),
    screen: String(row.screen),
    utmSource: String(row.utm_source),
    utmMedium: String(row.utm_medium),
    utmCampaign: String(row.utm_campaign),
  };
}

export async function recentSessions(days: RangeDays, limit = 40, liveOnly = false): Promise<SessionRow[]> {
  const db = getDb();
  const since = liveOnly ? new Date(Date.now() - 30 * 60e3).toISOString() : sinceIso(days);
  const column = liveOnly ? "last_seen" : "started_at";
  const rows = (await db
    .prepare(`SELECT * FROM visits WHERE ${column} >= ? ORDER BY ${column} DESC LIMIT ?`)
    .all(since, limit)) as Record<string, unknown>[];
  return rows.map(sessionFromRow);
}

export async function sessionDetail(
  sessionId: string
): Promise<{ session: SessionRow; pages: PageRow[] } | null> {
  const db = getDb();
  const row = (await db
    .prepare("SELECT * FROM visits WHERE session_id = ?")
    .get(sessionId)) as Record<string, unknown> | undefined;
  if (!row) return null;
  const pages = (await db
    .prepare("SELECT path, title, entered_at, seconds, scroll FROM visit_pages WHERE session_id = ? ORDER BY id ASC")
    .all(sessionId)) as { path: string; title: string; entered_at: string; seconds: number; scroll: number }[];
  return {
    session: sessionFromRow(row),
    pages: pages.map((p) => ({
      path: p.path,
      title: p.title,
      enteredAt: p.entered_at,
      seconds: Number(p.seconds),
      scroll: Number(p.scroll),
    })),
  };
}

export async function visitorSessions(visitorId: string, limit = 8): Promise<SessionRow[]> {
  const db = getDb();
  const rows = (await db
    .prepare("SELECT * FROM visits WHERE visitor_id = ? ORDER BY started_at DESC LIMIT ?")
    .all(visitorId, limit)) as Record<string, unknown>[];
  return rows.map(sessionFromRow);
}

export async function exportVisits(days: RangeDays): Promise<string[][]> {
  const db = getDb();
  const rows = (await db
    .prepare(
      `SELECT started_at, last_seen, entry_path, exit_path, pages, seconds, scroll, ref_host,
              utm_source, utm_medium, utm_campaign, country, region, city, device, browser, os,
              language, timezone, screen, visitor_id, session_id
       FROM visits WHERE started_at >= ? ORDER BY started_at DESC`,
    )
    .all(sinceIso(days))) as Record<string, string | number>[];
  const header = [
    "started_at", "last_seen", "entry_path", "exit_path", "pages", "seconds", "scroll_pct",
    "referrer_host", "utm_source", "utm_medium", "utm_campaign", "country", "region", "city",
    "device", "browser", "os", "language", "timezone", "screen", "visitor_id", "session_id",
  ];
  const keys = header;
  return [header, ...rows.map((row) => keys.map((k) => String(row[k] ?? "")))];
}

export async function clearVisits(beforeDays = 0): Promise<number> {
  const db = getDb();
  if (beforeDays <= 0) {
    const count = Number(((await db.prepare("SELECT COUNT(*) AS n FROM visits").get()) as { n: number }).n);
    await db.exec("DELETE FROM visit_pages; DELETE FROM visits; DELETE FROM visit_geo;");
    return count;
  }
  const cutoff = new Date(Date.now() - beforeDays * 864e5).toISOString();
  const count = Number(
    ((await db.prepare("SELECT COUNT(*) AS n FROM visits WHERE started_at < ?").get(cutoff)) as { n: number }).n
  );
  await db
    .prepare("DELETE FROM visit_pages WHERE session_id IN (SELECT session_id FROM visits WHERE started_at < ?)")
    .run(cutoff);
  await db.prepare("DELETE FROM visits WHERE started_at < ?").run(cutoff);
  return count;
}
