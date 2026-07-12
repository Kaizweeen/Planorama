import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { Notification } from "@/lib/types";

export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await query<Notification>(
    `SELECT id, tone, icon, text, ago, unread
     FROM planorama.notifications WHERE user_id = $1 ORDER BY id DESC`,
    [uid]
  );
  return NextResponse.json(rows);
}
