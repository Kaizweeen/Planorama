import { query } from "./db";
import type { Group } from "./types";

// $1 is always the current user's id (used for is_owner / is_self / my_dates).
const GROUP_FIELDS = `
  g.id, g.name, g.description, COALESCE(g.join_code, '') AS join_code,
  (g.user_id = $1) AS is_owner,
  COALESCE((
    SELECT json_agg(json_build_object(
      'user_id', u.id, 'name', u.full_name, 'avatar_url', u.avatar_url,
      'is_self', (u.id = $1), 'is_owner', (gm.role = 'owner'))
      ORDER BY (gm.role = 'owner') DESC, gm.joined_at, u.id)
    FROM planorama.group_members gm JOIN planorama.users u ON u.id = gm.user_id
    WHERE gm.group_id = g.id
  ), '[]'::json) AS members,
  COALESCE((
    SELECT json_agg(to_char(a.avail_date, 'YYYY-MM-DD') ORDER BY a.avail_date)
    FROM planorama.group_availability a
    WHERE a.group_id = g.id AND a.user_id = $1
  ), '[]'::json) AS my_dates,
  COALESCE((
    SELECT json_agg(row_to_json(x) ORDER BY x.date)
    FROM (
      SELECT to_char(a.avail_date, 'YYYY-MM-DD') AS date, count(*)::int AS count,
             json_agg(u.full_name ORDER BY u.full_name) AS names
      FROM planorama.group_availability a JOIN planorama.users u ON u.id = a.user_id
      WHERE a.group_id = g.id
      GROUP BY a.avail_date
    ) x
  ), '[]'::json) AS avail
`;

export async function groupsForUser(uid: number): Promise<Group[]> {
  return query<Group>(
    `SELECT ${GROUP_FIELDS}
       FROM planorama.groups g
      WHERE EXISTS (SELECT 1 FROM planorama.group_members gm
                     WHERE gm.group_id = g.id AND gm.user_id = $1)
      ORDER BY g.id`,
    [uid]
  );
}

export async function groupForUser(uid: number, groupId: number): Promise<Group | null> {
  const rows = await query<Group>(
    `SELECT ${GROUP_FIELDS}
       FROM planorama.groups g
      WHERE g.id = $2
        AND EXISTS (SELECT 1 FROM planorama.group_members gm
                     WHERE gm.group_id = g.id AND gm.user_id = $1)`,
    [uid, groupId]
  );
  return rows[0] ?? null;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// Replace a member's marked availability for a group with exactly `dates`.
export async function replaceAvailability(groupId: number, uid: number, dates: unknown): Promise<void> {
  const clean = Array.isArray(dates)
    ? [...new Set(dates.filter((d): d is string => typeof d === "string" && ISO.test(d)))]
    : [];
  await query("DELETE FROM planorama.group_availability WHERE group_id = $1 AND user_id = $2", [groupId, uid]);
  if (clean.length === 0) return;
  const placeholders = clean.map((_, i) => `($1, $2, $${i + 3})`).join(", ");
  await query(
    `INSERT INTO planorama.group_availability (group_id, user_id, avail_date)
     VALUES ${placeholders} ON CONFLICT DO NOTHING`,
    [groupId, uid, ...clean]
  );
}

export async function isMember(groupId: number, uid: number): Promise<boolean> {
  const rows = await query(
    "SELECT 1 FROM planorama.group_members WHERE group_id = $1 AND user_id = $2",
    [groupId, uid]
  );
  return rows.length > 0;
}
