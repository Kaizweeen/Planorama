import { neon } from "@neondatabase/serverless";
import { Pool, types, type PoolConfig } from "pg";

// Return BIGINT (int8, oid 20) as a JS number so ids are consistent everywhere
// (top-level columns and values nested in json_agg both come back as numbers).
// Safe here: no id will approach 2^53.
//
// This registers the parser on pg's global type registry, which the Neon HTTP
// driver also honours because we hand it `types` below.
types.setTypeParser(20, (v) => parseInt(v, 10));

const cs = process.env.DATABASE_URL || "";

// A driver is just "run this SQL, give me the rows" — that is all the app needs
// (every route handler goes through `query()`; nothing uses transactions,
// LISTEN/NOTIFY, or session state such as SET search_path).
type Driver = (text: string, params: unknown[]) => Promise<Record<string, unknown>[]>;

// Neon's HTTP driver: one stateless fetch per query, so there is no connection
// to pool, keep alive, or lose between serverless invocations. Only speaks to
// Neon, which is why `pg` stays as the fallback for a local Postgres.
function neonHttpDriver(connectionString: string): Driver {
  const sql = neon(connectionString);
  return async (text, params) =>
    (await sql.query(text, params, { types })) as Record<string, unknown>[];
}

// node-postgres over TCP: used for a local/self-hosted Postgres, and available
// on Neon too via DATABASE_DRIVER=pg.
function pgDriver(connectionString: string): Driver {
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
  const config: PoolConfig = { connectionString, max: 3 };
  if (process.env.DATABASE_SSL === "disable" || isLocal) {
    config.ssl = false;
  } else if (!/[?&]sslmode=/.test(connectionString)) {
    // Neon serves a publicly trusted certificate, so verify it properly.
    // A URL that already carries ?sslmode=… is left for pg to interpret.
    config.ssl = { rejectUnauthorized: true };
  }

  // Reuse a single pool across hot-reloads in dev.
  const globalForDb = globalThis as unknown as { _plPool?: Pool };
  const pool = globalForDb._plPool ?? new Pool(config);
  if (process.env.NODE_ENV !== "production") globalForDb._plPool = pool;

  return async (text, params) => (await pool.query(text, params)).rows;
}

// Neon by default; DATABASE_DRIVER=neon-http|pg forces one explicitly.
function selectDriver(): Driver {
  const forced = process.env.DATABASE_DRIVER;
  if (forced === "neon-http") return neonHttpDriver(cs);
  if (forced === "pg") return pgDriver(cs);
  if (forced) throw new Error(`Unknown DATABASE_DRIVER "${forced}" (expected "neon-http" or "pg")`);

  const isNeon = /(^|@|\.)[^/@]*\.neon\.tech(:\d+)?(\/|$|\?)/.test(cs);
  return isNeon ? neonHttpDriver(cs) : pgDriver(cs);
}

const globalForDriver = globalThis as unknown as { _plDriver?: Driver };
const driver = globalForDriver._plDriver ?? selectDriver();
if (process.env.NODE_ENV !== "production") globalForDriver._plDriver = driver;

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  return (await driver(text, params ?? [])) as T[];
}
