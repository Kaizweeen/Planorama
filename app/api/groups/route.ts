import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { PEOPLE, SELF_KEY } from "@/lib/people";
import type { Group } from "@/lib/types";

const GROUP_SELECT = `
  g.id, g.name, g.description,
  COALESCE((
    SELECT json_agg(json_build_object('member_key', m.member_key, 'name', m.name, 'is_self', m.is_self)
                    ORDER BY m.sort_order, m.id)
    FROM planorama.group_members m WHERE m.group_id = g.id
  ), '[]'::json) AS members
`;

export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await query<Group>(
    `SELECT ${GROUP_SELECT} FROM planorama.groups g WHERE g.user_id = $1 ORDER BY g.id`,
    [uid]
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, description, member_keys } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Please give the group a name." }, { status: 400 });

  const keys: string[] = Array.isArray(member_keys) ? member_keys.filter((k: string) => k in PEOPLE) : [];
  if (keys.length === 0) return NextResponse.json({ error: "Pick at least one member besides you." }, { status: 400 });

  const [self] = await query<{ full_name: string }>(
    "SELECT full_name FROM planorama.users WHERE id = $1", [uid]
  );

  const [g] = await query<{ id: number }>(
    "INSERT INTO planorama.groups (user_id, name, description) VALUES ($1,$2,$3) RETURNING id",
    [uid, name.trim(), (description || "").trim() || "Study group"]
  );

  // Self first, then the chosen members.
  await query(
    "INSERT INTO planorama.group_members (group_id, member_key, name, is_self, sort_order) VALUES ($1,$2,$3,true,0)",
    [g.id, SELF_KEY, self.full_name]
  );
  let order = 1;
  for (const k of keys) {
    await query(
      "INSERT INTO planorama.group_members (group_id, member_key, name, is_self, sort_order) VALUES ($1,$2,$3,false,$4)",
      [g.id, k, PEOPLE[k].name, order++]
    );
  }

  await query(
    "INSERT INTO planorama.notifications (user_id, tone, icon, text) VALUES ($1,'purple','spark',$2)",
    [uid, `You created the group “${name.trim()}”.`]
  );

  const [full] = await query<Group>(
    `SELECT ${GROUP_SELECT} FROM planorama.groups g WHERE g.id = $1`, [g.id]
  );
  return NextResponse.json(full);
}
