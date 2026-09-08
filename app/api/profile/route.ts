import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { isStorableAvatar } from "@/lib/avatar";
import type { User } from "@/lib/types";

const SELECT =
  "id, full_name, email, avatar_url, (password IS NOT NULL) AS has_password, course, week_start, notif_email, notif_push";

export async function PATCH(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  const add = (col: string, val: unknown) => { sets.push(`${col} = $${i++}`); values.push(val); };
  if ("full_name" in body && String(body.full_name).trim()) add("full_name", String(body.full_name).trim());
  if ("email" in body) add("email", String(body.email).trim().toLowerCase());
  if ("course" in body) add("course", String(body.course).trim());
  if ("avatar_url" in body) {
    const v = body.avatar_url;
    if (v === null || v === "") add("avatar_url", null);
    else if (typeof v === "string" && isStorableAvatar(v)) add("avatar_url", v);
    else return NextResponse.json({ error: "That photo couldn't be saved." }, { status: 400 });
  }
  if ("week_start" in body) add("week_start", Number(body.week_start) === 1 ? 1 : 0);
  if ("notif_email" in body) add("notif_email", !!body.notif_email);
  if ("notif_push" in body) add("notif_push", !!body.notif_push);
  if (sets.length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  values.push(uid);
  try {
    const rows = await query<User>(
      `UPDATE planorama.users SET ${sets.join(", ")} WHERE id = $${i} RETURNING ${SELECT}`,
      values
    );
    return NextResponse.json(rows[0]);
  } catch (e) {
    const err = e as { code?: string };
    if (err.code === "23505") return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
    throw e;
  }
}
