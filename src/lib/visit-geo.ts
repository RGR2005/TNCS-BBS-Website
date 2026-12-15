import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";

/**
 * Where a visit came from, resolved server-side only.
 *
 * The order is deliberate: edge headers first (Vercel and Cloudflare both hand
 * the country over for free, the city too on Vercel), then an optional lookup
 * service set in VISIT_GEO_URL, then nothing. Raw IPs are never stored — only a
 * salted SHA-256 hash, which is also the cache key.
 */

export type Location = { country: string; region: string; city: string };

const LOCAL: Location = { country: "LOCAL", region: "", city: "" };
const EMPTY: Location = { country: "", region: "", city: "" };

export function requestIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    ""
  );
}

export function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === "::1" || ip === "127.0.0.1" || ip.startsWith("::ffff:127.")) return true;
  if (/^10\./.test(ip) || /^192\.168\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (/^(fc|fd|fe80:)/i.test(ip)) return true;
  return false;
}

export function hashIp(ip: string): string {
  const salt = process.env.VISIT_SALT || "bbs-rebar-visits";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

function clean(value: string | null | undefined): string {
  if (!value) return "";
  let out = value;
  try {
    out = decodeURIComponent(value);
  } catch {
    /* header was not percent-encoded */
  }
  return out.trim().slice(0, 80);
}

function fromHeaders(headers: Headers): Location | null {
  const vercelCountry = headers.get("x-vercel-ip-country");
  if (vercelCountry) {
    return {
      country: vercelCountry.toUpperCase().slice(0, 2),
      region: clean(headers.get("x-vercel-ip-country-region")),
      city: clean(headers.get("x-vercel-ip-city")),
    };
  }
  const cfCountry = headers.get("cf-ipcountry");
  if (cfCountry && cfCountry !== "XX" && cfCountry !== "T1") {
    return {
      country: cfCountry.toUpperCase().slice(0, 2),
      region: clean(headers.get("cf-region")),
      city: clean(headers.get("cf-ipcity")),
    };
  }
  // Netlify passes its own lookup as base64 JSON. It comes after Cloudflare on
  // purpose: behind the Cloudflare proxy it would describe Cloudflare's edge.
  const netlifyGeo = headers.get("x-nf-geo");
  if (netlifyGeo) {
    try {
      const geo = JSON.parse(Buffer.from(netlifyGeo, "base64").toString("utf8")) as {
        city?: string;
        country?: { code?: string };
        subdivision?: { code?: string; name?: string };
      };
      const code = (geo.country?.code ?? "").toUpperCase();
      if (code.length === 2) {
        return {
          country: code,
          region: clean(geo.subdivision?.name ?? geo.subdivision?.code),
          city: clean(geo.city),
        };
      }
    } catch {
      /* unreadable header: fall through to the lookup service */
    }
  }
  return null;
}

type LookupShape = {
  country?: string;
  country_name?: string;
  country_code?: string;
  countryCode?: string;
  region?: string;
  regionName?: string;
  city?: string;
  status?: string;
};

async function fromProvider(ip: string): Promise<Location | null> {
  const template = process.env.VISIT_GEO_URL;
  if (!template || !template.includes("{ip}")) return null;
  const url = template.replace("{ip}", encodeURIComponent(ip));
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(1600),
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as LookupShape;
    if (data.status === "fail") return null;
    const code = (data.country_code || data.countryCode || data.country || "").toUpperCase();
    if (!code || code.length !== 2) return null;
    return {
      country: code,
      region: (data.regionName || data.region || "").slice(0, 80),
      city: (data.city || "").slice(0, 80),
    };
  } catch {
    return null;
  }
}

const CACHE_DAYS = 7;
const RETRY_HOURS = 1;
const failedAt = new Map<string, number>();

export async function resolveLocation(
  ip: string,
  ipHash: string,
  headers: Headers,
): Promise<Location> {
  const direct = fromHeaders(headers);
  if (direct) return direct;
  if (!ip || isPrivateIp(ip)) return LOCAL;

  const db = getDb();
  const cached = (await db
    .prepare("SELECT country, region, city, at FROM visit_geo WHERE ip_hash = ?")
    .get(ipHash)) as { country: string; region: string; city: string; at: string } | undefined;
  if (cached) {
    const ageMs = Date.now() - Date.parse(cached.at);
    if (cached.country && ageMs < CACHE_DAYS * 864e5) {
      return { country: cached.country, region: cached.region, city: cached.city };
    }
  }

  const recentFail = failedAt.get(ipHash);
  if (recentFail && Date.now() - recentFail < RETRY_HOURS * 36e5) return EMPTY;

  const found = await fromProvider(ip);
  if (!found) {
    failedAt.set(ipHash, Date.now());
    return EMPTY;
  }
  await db
    .prepare(
      `INSERT INTO visit_geo (ip_hash, country, region, city, at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(ip_hash) DO UPDATE SET country = excluded.country, region = excluded.region,
         city = excluded.city, at = excluded.at`,
    )
    .run(ipHash, found.country, found.region, found.city, new Date().toISOString());
  return found;
}

export type Agent = { device: "desktop" | "mobile" | "tablet"; browser: string; os: string; bot: boolean };

const BOT = /bot|crawler|spider|crawl|slurp|headless|lighthouse|preview|monitor|pingdom|uptime|facebookexternalhit|whatsapp|telegrambot|bingpreview|ahrefs|semrush|python-requests|curl\/|wget\//i;

export function readAgent(ua: string): Agent {
  const s = ua || "";
  const isTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(s);
  const isMobile = !isTablet && /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(s);
  const device: Agent["device"] = isTablet ? "tablet" : isMobile ? "mobile" : "desktop";

  let browser = "Other";
  if (/Edg\//i.test(s)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(s)) browser = "Opera";
  else if (/SamsungBrowser/i.test(s)) browser = "Samsung Internet";
  else if (/Firefox\/|FxiOS/i.test(s)) browser = "Firefox";
  else if (/Chrome\/|CriOS/i.test(s)) browser = "Chrome";
  else if (/Safari\//i.test(s)) browser = "Safari";

  let os = "Other";
  if (/Windows/i.test(s)) os = "Windows";
  else if (/Android/i.test(s)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(s)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(s)) os = "macOS";
  else if (/Linux/i.test(s)) os = "Linux";

  return { device, browser, os, bot: BOT.test(s) };
}

export type RefInfo = {
  referrer: string;
  refHost: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
};

export function readReferrer(raw: string): RefInfo {
  const info: RefInfo = { referrer: "", refHost: "", utmSource: "", utmMedium: "", utmCampaign: "" };
  if (!raw) return info;
  let url: URL | null = null;
  try {
    url = new URL(raw);
  } catch {
    url = null;
  }
  info.referrer = (url ? url.href : raw).slice(0, 500);
  if (url) {
    info.refHost = url.hostname.replace(/^www\./, "").slice(0, 120);
    info.utmSource = (url.searchParams.get("utm_source") || "").slice(0, 80);
    info.utmMedium = (url.searchParams.get("utm_medium") || "").slice(0, 80);
    info.utmCampaign = (url.searchParams.get("utm_campaign") || "").slice(0, 120);
  }
  return info;
}
