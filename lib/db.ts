import { Pool, types } from "pg";

// Return BIGINT (int8, oid 20) as a JS number so ids are consistent everywhere
// (top-level columns and values nested in json_agg both come back as numbers).
// Safe here: no id will approach 2^53.
types.setTypeParser(20, (v) => parseInt(v, 10));

// Reuse a single pool across hot-reloads in dev.
const globalForDb = globalThis as unknown as { _plPool?: Pool };

// Supabase requires SSL; a local Postgres (localhost) or DATABASE_SSL=disable does not.
const cs = process.env.DATABASE_URL || "";
const disableSsl = process.env.DATABASE_SSL === "disable" || /@(localhost|127\.0\.0\.1)[:/]/.test(cs);

const pool =
  globalForDb._plPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: disableSsl ? false : { rejectUnauthorized: false },
    max: 3,
  });

if (process.env.NODE_ENV !== "production") globalForDb._plPool = pool;

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const res = await pool.query(text, params);
  return res.rows as T[];
}
