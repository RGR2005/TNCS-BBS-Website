// Prints row counts in the Turso database named in .env.local, and how long a
// round trip takes from this computer.
//
//   node scripts/turso-check.mjs
import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client/web";

function env(name) {
  if (process.env[name]) return process.env[name];
  const file = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const line = file.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
  return line ? line.slice(name.length + 1).trim() : "";
}

const url = env("TURSO_DATABASE_URL").replace(/^libsql:\/\//, "https://");
const authToken = env("TURSO_AUTH_TOKEN");
if (!url || !authToken) {
  console.error("TURSO_DATABASE_URL or TURSO_AUTH_TOKEN is empty in .env.local");
  process.exit(1);
}

const client = createClient({ url, authToken });
const started = Date.now();
await client.execute("SELECT 1");
console.log(`round trip: ${Date.now() - started} ms`);

const tables = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
for (const row of tables.rows) {
  const name = String(row.name);
  const count = await client.execute(`SELECT COUNT(*) AS n FROM "${name}"`);
  console.log(`${name}: ${count.rows[0].n}`);
}
client.close();
