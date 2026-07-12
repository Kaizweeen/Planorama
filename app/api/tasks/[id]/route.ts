import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { Task } from "@/lib/types";

const SELECT = "id, title, due_label, is_today, completed";
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();

  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  const add = (col: string, val: unknown) => { sets.push(`${col} = $${i++}`); values.push(val); };
  if ("title" in body) add("title", String(body.title).trim());
  if ("due_label" in body) add("due_label", String(body.due_label));
  if ("completed" in body) add("completed", !!body.completed);
  if (sets.length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  values.push(id, uid);
  const rows = await query<Task>(
    `UPDATE planorama.tasks SET ${sets.join(", ")} WHERE id = $${i++} AND user_id = $${i} RETURNING ${SELECT}`,
    values
  );
  if (rows.length === 0) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await query("DELETE FROM planorama.tasks WHERE id = $1 AND user_id = $2", [id, uid]);
  return NextResponse.json({ ok: true });
}
