import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { Meeting } from "@/lib/types";

const SELECT =
  "id, group_id, title, date_label, time_label, avail_label, y, m, d, notes, members";

export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await query<Meeting>(
    `SELECT ${SELECT} FROM planorama.meetings WHERE user_id = $1 ORDER BY id DESC`,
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
  const members = Array.isArray(b.members) ? b.members : [];
  const rows = await query<Meeting>(
    `INSERT INTO planorama.meetings
       (user_id, group_id, title, date_label, time_label, avail_label, y, m, d, notes, members)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING ${SELECT}`,
    [
      uid, b.group_id ?? null, b.title.trim(), b.date_label, b.time_label,
      b.avail_label ?? "", b.y, b.m, b.d, (b.notes ?? "").trim(), JSON.stringify(members),
    ]
  );
  await query(
    "INSERT INTO planorama.notifications (user_id, tone, icon, text) VALUES ($1,'green','check',$2)",
    [uid, `Meeting scheduled: “${b.title.trim()}” · ${b.date_label}, ${b.time_label}.`]
  );
  return NextResponse.json(rows[0]);
}
