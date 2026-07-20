import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { isMember } from "@/lib/groups";

// Meetings I created, plus every meeting in a group I belong to.
export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await query(
    `SELECT m.id, m.group_id, g.name AS group_name, m.title, m.date_label, m.time_label,
            m.avail_label, m.y, m.m, m.d, m.notes, m.members
       FROM planorama.meetings m
       LEFT JOIN planorama.groups g ON g.id = m.group_id
      WHERE m.user_id = $1
         OR m.group_id IN (SELECT group_id FROM planorama.group_members WHERE user_id = $1)
      ORDER BY m.y DESC, m.m DESC, m.d DESC, m.id DESC`,
    [uid]
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json();
  if (!b.title?.trim() || b.y == null || b.m == null || b.d == null) {
    return NextResponse.json({ error: "Missing meeting details." }, { status: 400 });
  }
  const gid = b.group_id == null ? null : Number(b.group_id);
  if (gid !== null && !(await isMember(gid, uid))) {
    return NextResponse.json({ error: "You're not in that group." }, { status: 403 });
  }
  const members = Array.isArray(b.members) ? b.members.map(String) : [];

  const rows = await query(
    `WITH ins AS (
       INSERT INTO planorama.meetings
         (user_id, group_id, title, date_label, time_label, avail_label, y, m, d, notes, members)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING id, group_id, title, date_label, time_label, avail_label, y, m, d, notes, members
     )
     SELECT ins.*, g.name AS group_name
       FROM ins LEFT JOIN planorama.groups g ON g.id = ins.group_id`,
    [
      uid, gid, b.title.trim(), b.date_label, b.time_label,
      b.avail_label ?? "", b.y, b.m, b.d, (b.notes ?? "").trim(), JSON.stringify(members),
    ]
  );

  await query(
    "INSERT INTO planorama.notifications (user_id, tone, icon, text) VALUES ($1,'green','check',$2)",
    [uid, `Meeting scheduled: “${b.title.trim()}” · ${b.date_label}, ${b.time_label}.`]
  );

  return NextResponse.json(rows[0]);
}
