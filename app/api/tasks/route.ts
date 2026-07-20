import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { isMember } from "@/lib/groups";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const cleanDate = (v: unknown): string | null => (typeof v === "string" && ISO.test(v) ? v : null);

// Personal tasks (mine, no group) + group tasks for every group I'm in.
export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await query(
    `SELECT t.id, t.title, to_char(t.due_date, 'YYYY-MM-DD') AS due_date,
            t.completed, t.group_id, g.name AS group_name
       FROM planorama.tasks t
       LEFT JOIN planorama.groups g ON g.id = t.group_id
      WHERE (t.group_id IS NULL AND t.user_id = $1)
         OR t.group_id IN (SELECT group_id FROM planorama.group_members WHERE user_id = $1)
      ORDER BY t.completed, (t.due_date IS NULL), t.due_date, t.created_at DESC`,
    [uid]
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, due_date, group_id } = await req.json();
  if (!title?.trim()) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const gid = group_id == null ? null : Number(group_id);
  if (gid !== null && !(await isMember(gid, uid))) {
    return NextResponse.json({ error: "You're not in that group." }, { status: 403 });
  }

  const rows = await query(
    `WITH ins AS (
       INSERT INTO planorama.tasks (user_id, group_id, title, due_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, due_date, completed, group_id
     )
     SELECT ins.id, ins.title, to_char(ins.due_date, 'YYYY-MM-DD') AS due_date,
            ins.completed, ins.group_id, g.name AS group_name
       FROM ins LEFT JOIN planorama.groups g ON g.id = ins.group_id`,
    [uid, gid, title.trim(), cleanDate(due_date)]
  );
  return NextResponse.json(rows[0]);
}
