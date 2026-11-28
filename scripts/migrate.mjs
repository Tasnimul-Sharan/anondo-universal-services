import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnvFile(filename) {
  const fullPath = path.join(rootDir, filename);
  if (!existsSync(fullPath)) return;
  const content = readFileSync(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env");
loadEnvFile(".env.local");

// Per Neon Postgres best practices: use the direct (unpooled) connection for schema migrations.
const rawUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!rawUrl) {
  console.error("ERROR: Neither DATABASE_URL_UNPOOLED nor DATABASE_URL is set.");
  process.exit(1);
}
const connectionString = rawUrl.includes("uselibpqcompat=")
  ? rawUrl
  : rawUrl.replace(/([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/, "$1sslmode=verify-full");

const isDirect = !connectionString.includes("-pooler.");
console.log(
  `Applying db/schema.sql using ${isDirect ? "direct (unpooled)" : "pooled"} connection...`
);

const client = new pg.Client({ connectionString });
try {
  await client.connect();
  const sql = await readFile(path.join(rootDir, "db", "schema.sql"), "utf8");
  await client.query(sql);

  const check = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name LIKE 'recruitment_%'
    ORDER BY table_name;
  `);
  console.log(
    "Migration succeeded. Active recruitment relations:",
    check.rows.map((r) => r.table_name).join(", ")
  );
} finally {
  await client.end();
}
