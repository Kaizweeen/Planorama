import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { unread } = await req.json();
  await query(
    "UPDATE planorama.notifications SET unread = $1 WHERE id = $2 AND user_id = $3",
    [!!unread, id, uid]
  );
  return NextResponse.json({ ok: true });
}
