import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { Task } from "@/lib/types";

const SELECT = "id, title, due_label, is_today, completed";

export async function GET() {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await query<Task>(
    `SELECT ${SELECT} FROM planorama.tasks WHERE user_id = $1 ORDER BY completed, created_at DESC`,
    [uid]
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { title, due_label } = await req.json();
  if (!title?.trim()) return NextResponse.json({ error: "Title is required." }, { status: 400 });
  const rows = await query<Task>(
    `INSERT INTO planorama.tasks (user_id, title, due_label) VALUES ($1, $2, $3) RETURNING ${SELECT}`,
    [uid, title.trim(), (due_label || "").trim() || "No due date"]
  );
  return NextResponse.json(rows[0]);
}
