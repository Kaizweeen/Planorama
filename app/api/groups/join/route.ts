import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { groupForUser, replaceAvailability } from "@/lib/groups";

export async function POST(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code, available_dates } = await req.json();
  if (!code?.trim()) {
    return NextResponse.json({ error: "Enter the group code." }, { status: 400 });
  }

  const [g] = await query<{ id: number; name: string }>(
    "SELECT id, name FROM planorama.groups WHERE upper(join_code) = upper($1)",
    [code.trim()]
  );
  if (!g) {
    return NextResponse.json({ error: "No group found with that code." }, { status: 404 });
  }

  const already = await query(
    "SELECT 1 FROM planorama.group_members WHERE group_id = $1 AND user_id = $2",
    [g.id, uid]
  );

  await query(
    `INSERT INTO planorama.group_members (group_id, user_id, role)
     VALUES ($1,$2,'member') ON CONFLICT (group_id, user_id) DO NOTHING`,
    [g.id, uid]
  );
  await replaceAvailability(g.id, uid, available_dates);

  if (already.length === 0) {
    // Let the owner know someone joined.
    const [me] = await query<{ full_name: string }>("SELECT full_name FROM planorama.users WHERE id = $1", [uid]);
    await query(
      `INSERT INTO planorama.notifications (user_id, tone, icon, text)
       SELECT g.user_id, 'green', 'check', $2
         FROM planorama.groups g WHERE g.id = $1 AND g.user_id <> $3`,
      [g.id, `${me.full_name} joined your group “${g.name}”.`, uid]
    );
  }

  return NextResponse.json(await groupForUser(uid, g.id));
}
