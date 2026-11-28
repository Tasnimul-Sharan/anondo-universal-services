import pg from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { RequestError } from "./validation.mjs";

const { Pool, types } = pg;

// Keep DATE columns as 'YYYY-MM-DD' strings and timestamps as ISO strings
// so Next.js SSR props and JSON API responses serialize cleanly and deterministically.
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1184, (value) => new Date(value).toISOString());
types.setTypeParser(1114, (value) => new Date(`${value}Z`).toISOString());

const globalForDb = globalThis;

let testDbOverride = null;

export function setTestDb(mockDb) {
  testDbOverride = mockDb;
}

export function normalizeConnectionString(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return rawUrl;
  if (rawUrl.includes("uselibpqcompat=")) return rawUrl;
  return rawUrl.replace(/([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/, "$1sslmode=verify-full");
}

export function database() {
  if (testDbOverride) return testDbOverride;

  const rawConnectionString = process.env.DATABASE_URL;
  if (!rawConnectionString) {
    throw new RequestError(
      "Recruitment database is not configured yet. Set DATABASE_URL and restart.",
      503
    );
  }
  const connectionString = normalizeConnectionString(rawConnectionString);

  if (
    !globalForDb.__auslPgPool ||
    globalForDb.__auslPgUrl !== connectionString
  ) {
    const pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    try {
      attachDatabasePool(pool);
    } catch {
      // Safe fallback outside Vercel Fluid compute runtime.
    }
    globalForDb.__auslPgPool = pool;
    globalForDb.__auslPgUrl = connectionString;
  }

  return globalForDb.__auslPgPool;
}
