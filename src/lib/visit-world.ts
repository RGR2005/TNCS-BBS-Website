/**
 * Country centroids and flag glyphs for the visitor screen. Shared between the
 * server aggregation and the client map, so it stays free of node imports.
 *
 * The world silhouette in `world-map.ts` is equirectangular into a 720 x 348
 * viewBox, 2 px per degree on both axes: x = (lon + 180) * 2, y = (90 - lat) * 2.
 * Markers use the same projection so they sit on the land, not beside it.
 */

export type CountryPoint = { code: string; name: string; lat: number; lon: number };

export const COUNTRIES: CountryPoint[] = [
  { code: "IN", name: "India", lat: 21.0, lon: 78.0 },
  { code: "US", name: "United States", lat: 38.0, lon: -97.0 },
  { code: "CA", name: "Canada", lat: 56.1, lon: -106.3 },
  { code: "AE", name: "United Arab Emirates", lat: 24.0, lon: 54.0 },
  { code: "SA", name: "Saudi Arabia", lat: 24.0, lon: 45.0 },
  { code: "QA", name: "Qatar", lat: 25.3, lon: 51.2 },
  { code: "KW", name: "Kuwait", lat: 29.3, lon: 47.5 },
  { code: "OM", name: "Oman", lat: 21.0, lon: 57.0 },
  { code: "BH", name: "Bahrain", lat: 26.0, lon: 50.5 },
  { code: "GB", name: "United Kingdom", lat: 54.0, lon: -2.0 },
  { code: "IE", name: "Ireland", lat: 53.4, lon: -8.0 },
  { code: "DE", name: "Germany", lat: 51.0, lon: 10.4 },
  { code: "FR", name: "France", lat: 46.6, lon: 2.4 },
  { code: "NL", name: "Netherlands", lat: 52.2, lon: 5.5 },
  { code: "BE", name: "Belgium", lat: 50.6, lon: 4.6 },
  { code: "ES", name: "Spain", lat: 40.2, lon: -3.6 },
  { code: "PT", name: "Portugal", lat: 39.6, lon: -8.0 },
  { code: "IT", name: "Italy", lat: 42.8, lon: 12.6 },
  { code: "CH", name: "Switzerland", lat: 46.8, lon: 8.2 },
  { code: "AT", name: "Austria", lat: 47.6, lon: 14.1 },
  { code: "SE", name: "Sweden", lat: 60.1, lon: 15.6 },
  { code: "NO", name: "Norway", lat: 60.5, lon: 8.5 },
  { code: "DK", name: "Denmark", lat: 56.0, lon: 10.0 },
  { code: "FI", name: "Finland", lat: 61.9, lon: 25.7 },
  { code: "PL", name: "Poland", lat: 51.9, lon: 19.1 },
  { code: "CZ", name: "Czechia", lat: 49.8, lon: 15.5 },
  { code: "SK", name: "Slovakia", lat: 48.7, lon: 19.7 },
  { code: "HU", name: "Hungary", lat: 47.2, lon: 19.5 },
  { code: "RO", name: "Romania", lat: 45.9, lon: 24.9 },
  { code: "BG", name: "Bulgaria", lat: 42.7, lon: 25.5 },
  { code: "GR", name: "Greece", lat: 39.1, lon: 21.8 },
  { code: "TR", name: "Türkiye", lat: 39.0, lon: 35.2 },
  { code: "RU", name: "Russia", lat: 61.5, lon: 95.0 },
  { code: "UA", name: "Ukraine", lat: 48.4, lon: 31.2 },
  { code: "IL", name: "Israel", lat: 31.0, lon: 34.9 },
  { code: "JO", name: "Jordan", lat: 30.6, lon: 36.2 },
  { code: "LB", name: "Lebanon", lat: 33.9, lon: 35.9 },
  { code: "IQ", name: "Iraq", lat: 33.2, lon: 43.7 },
  { code: "IR", name: "Iran", lat: 32.4, lon: 53.7 },
  { code: "PK", name: "Pakistan", lat: 30.4, lon: 69.3 },
  { code: "BD", name: "Bangladesh", lat: 23.7, lon: 90.4 },
  { code: "NP", name: "Nepal", lat: 28.4, lon: 84.1 },
  { code: "LK", name: "Sri Lanka", lat: 7.9, lon: 80.8 },
  { code: "MV", name: "Maldives", lat: 3.2, lon: 73.2 },
  { code: "BT", name: "Bhutan", lat: 27.5, lon: 90.4 },
  { code: "MM", name: "Myanmar", lat: 21.9, lon: 95.9 },
  { code: "TH", name: "Thailand", lat: 15.9, lon: 101.0 },
  { code: "VN", name: "Vietnam", lat: 14.1, lon: 108.3 },
  { code: "MY", name: "Malaysia", lat: 4.2, lon: 101.9 },
  { code: "SG", name: "Singapore", lat: 1.35, lon: 103.8 },
  { code: "ID", name: "Indonesia", lat: -2.5, lon: 118.0 },
  { code: "PH", name: "Philippines", lat: 12.9, lon: 121.8 },
  { code: "CN", name: "China", lat: 35.9, lon: 104.2 },
  { code: "HK", name: "Hong Kong", lat: 22.4, lon: 114.1 },
  { code: "TW", name: "Taiwan", lat: 23.7, lon: 120.9 },
  { code: "KR", name: "South Korea", lat: 35.9, lon: 127.8 },
  { code: "JP", name: "Japan", lat: 36.2, lon: 138.3 },
  { code: "AU", name: "Australia", lat: -25.3, lon: 133.8 },
  { code: "NZ", name: "New Zealand", lat: -41.0, lon: 174.9 },
  { code: "ZA", name: "South Africa", lat: -30.6, lon: 22.9 },
  { code: "NG", name: "Nigeria", lat: 9.1, lon: 8.7 },
  { code: "KE", name: "Kenya", lat: -0.02, lon: 37.9 },
  { code: "TZ", name: "Tanzania", lat: -6.4, lon: 34.9 },
  { code: "UG", name: "Uganda", lat: 1.4, lon: 32.3 },
  { code: "ET", name: "Ethiopia", lat: 9.1, lon: 40.5 },
  { code: "GH", name: "Ghana", lat: 7.9, lon: -1.0 },
  { code: "EG", name: "Egypt", lat: 26.8, lon: 30.8 },
  { code: "MA", name: "Morocco", lat: 31.8, lon: -7.1 },
  { code: "DZ", name: "Algeria", lat: 28.0, lon: 1.7 },
  { code: "TN", name: "Tunisia", lat: 33.9, lon: 9.5 },
  { code: "BR", name: "Brazil", lat: -14.2, lon: -51.9 },
  { code: "AR", name: "Argentina", lat: -38.4, lon: -63.6 },
  { code: "CL", name: "Chile", lat: -35.7, lon: -71.5 },
  { code: "CO", name: "Colombia", lat: 4.6, lon: -74.3 },
  { code: "PE", name: "Peru", lat: -9.2, lon: -75.0 },
  { code: "MX", name: "Mexico", lat: 23.6, lon: -102.6 },
  { code: "GT", name: "Guatemala", lat: 15.8, lon: -90.2 },
  { code: "CU", name: "Cuba", lat: 21.5, lon: -77.8 },
  { code: "JM", name: "Jamaica", lat: 18.1, lon: -77.3 },
  { code: "TT", name: "Trinidad and Tobago", lat: 10.7, lon: -61.2 },
  { code: "GY", name: "Guyana", lat: 4.9, lon: -58.9 },
  { code: "KZ", name: "Kazakhstan", lat: 48.0, lon: 66.9 },
  { code: "UZ", name: "Uzbekistan", lat: 41.4, lon: 64.6 },
  { code: "AF", name: "Afghanistan", lat: 33.9, lon: 67.7 },
  { code: "AZ", name: "Azerbaijan", lat: 40.1, lon: 47.6 },
  { code: "GE", name: "Georgia", lat: 42.3, lon: 43.4 },
  { code: "AM", name: "Armenia", lat: 40.1, lon: 45.0 },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code.toUpperCase(), c]));

export function countryPoint(code: string): CountryPoint | null {
  return BY_CODE.get(code.toUpperCase()) ?? null;
}

/** "IN" becomes the flag emoji; anything that is not a two-letter code passes through. */
export function flag(code: string): string {
  const up = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(up)) return "";
  return String.fromCodePoint(...[...up].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

export type Placed = { code: string; name: string; x: number; y: number };

/** Where a country sits on the 720 x 348 world silhouette. */
export function placeCountry(code: string): Placed | null {
  const point = countryPoint(code);
  if (!point) return null;
  return {
    code: point.code,
    name: point.name,
    x: Math.min(716, Math.max(4, (point.lon + 180) * 2)),
    y: Math.min(344, Math.max(4, (90 - point.lat) * 2)),
  };
}
