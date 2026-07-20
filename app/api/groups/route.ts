import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { makeJoinCode } from "@/lib/code";
import { groupsForUser, groupForUser, replaceAvailability } from "@/lib/groups";

export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await groupsForUser(uid));
}

export async function POST(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, description, available_dates } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Please give the group a name." }, { status: 400 });
  }

  // Insert the group with a unique join code (retry on the rare collision).
  let groupId: number | null = null;
  for (let attempt = 0; attempt < 6 && groupId === null; attempt++) {
    try {
      const [g] = await query<{ id: number }>(
        "INSERT INTO planorama.groups (user_id, name, description, join_code) VALUES ($1,$2,$3,$4) RETURNING id",
        [uid, name.trim(), (description || "").trim(), makeJoinCode()]
      );
      groupId = g.id;
    } catch (e) {
      if ((e as { code?: string }).code === "23505") continue; // duplicate code — retry
      throw e;
    }
  }
  if (groupId === null) {
    return NextResponse.json({ error: "Could not generate a join code, please try again." }, { status: 500 });
  }

  await query(
    "INSERT INTO planorama.group_members (group_id, user_id, role) VALUES ($1,$2,'owner')",
    [groupId, uid]
  );
  await replaceAvailability(groupId, uid, available_dates);

  await query(
    "INSERT INTO planorama.notifications (user_id, tone, icon, text) VALUES ($1,'purple','spark',$2)",
    [uid, `You created the group “${name.trim()}”. Share the code to invite others.`]
  );

  return NextResponse.json(await groupForUser(uid, groupId));
}
