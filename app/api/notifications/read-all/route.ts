import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await query(
    "UPDATE planorama.notifications SET unread = false WHERE user_id = $1 AND unread = true",
    [uid]
  );
  return NextResponse.json({ ok: true });
}
