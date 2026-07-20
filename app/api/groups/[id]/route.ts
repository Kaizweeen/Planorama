import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { groupForUser, replaceAvailability, isMember } from "@/lib/groups";

type Ctx = { params: Promise<{ id: string }> };

// Update my availability (any member) and, for the owner, name/description.
export async function PATCH(req: Request, { params }: Ctx) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const groupId = Number((await params).id);
  if (!(await isMember(groupId, uid))) {
    return NextResponse.json({ error: "You're not in this group." }, { status: 403 });
  }

  const body = await req.json();

  if ("name" in body || "description" in body) {
    const [g] = await query<{ user_id: number }>("SELECT user_id FROM planorama.groups WHERE id = $1", [groupId]);
    if (g && g.user_id === uid) {
      if ("name" in body && String(body.name).trim()) {
        await query("UPDATE planorama.groups SET name = $1 WHERE id = $2", [String(body.name).trim(), groupId]);
      }
      if ("description" in body) {
        await query("UPDATE planorama.groups SET description = $1 WHERE id = $2", [String(body.description).trim(), groupId]);
      }
    }
  }

  if ("available_dates" in body) {
    await replaceAvailability(groupId, uid, body.available_dates);
  }

  return NextResponse.json(await groupForUser(uid, groupId));
}

// Owner deletes the whole group; a member leaves it.
export async function DELETE(_req: Request, { params }: Ctx) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const groupId = Number((await params).id);

  const [g] = await query<{ user_id: number }>("SELECT user_id FROM planorama.groups WHERE id = $1", [groupId]);
  if (!g) return NextResponse.json({ error: "Group not found." }, { status: 404 });
  if (!(await isMember(groupId, uid))) {
    return NextResponse.json({ error: "You're not in this group." }, { status: 403 });
  }

  if (g.user_id === uid) {
    await query("DELETE FROM planorama.groups WHERE id = $1", [groupId]); // cascades members/availability
    return NextResponse.json({ ok: true, left: false });
  }

  await query("DELETE FROM planorama.group_members WHERE group_id = $1 AND user_id = $2", [groupId, uid]);
  await query("DELETE FROM planorama.group_availability WHERE group_id = $1 AND user_id = $2", [groupId, uid]);
  return NextResponse.json({ ok: true, left: true });
}
