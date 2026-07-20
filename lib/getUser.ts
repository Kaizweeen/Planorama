import { query } from "./db";
import { getSession } from "./session";
import type { User } from "./types";

export async function getCurrentUser(): Promise<User | null> {
  const uid = await getSession();
  if (!uid) return null;
  const rows = await query<User>(
    `SELECT id, full_name, email, avatar_url,
            (password IS NOT NULL) AS has_password,
            course, week_start, notif_email, notif_push
     FROM planorama.users WHERE id = $1`,
    [uid]
  );
  return rows[0] ?? null;
}
