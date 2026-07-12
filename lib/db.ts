import { Pool } from "pg";

// Reuse a single pool across hot-reloads in dev.
const globalForDb = globalThis as unknown as { _plPool?: Pool };

const pool =
  globalForDb._plPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }, // Supabase requires SSL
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
