import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// A task is editable if it's my personal task, or a group task in a group I'm in.
const ACCESS = `(
  (t.group_id IS NULL AND t.user_id = $UID) OR
  t.group_id IN (SELECT group_id FROM planorama.group_members WHERE user_id = $UID)
)`;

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
  if ("completed" in body) add("completed", !!body.completed);
  if ("due_date" in body) add("due_date", typeof body.due_date === "string" && ISO.test(body.due_date) ? body.due_date : null);
  if (sets.length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const uidParam = i++; values.push(uid);
  const idParam = i++; values.push(id);
  const rows = await query(
    `WITH upd AS (
       UPDATE planorama.tasks t SET ${sets.join(", ")}
        WHERE t.id = $${idParam} AND ${ACCESS.replaceAll("$UID", `$${uidParam}`)}
        RETURNING t.id, t.title, t.due_date, t.completed, t.group_id
     )
     SELECT upd.id, upd.title, to_char(upd.due_date, 'YYYY-MM-DD') AS due_date,
            upd.completed, upd.group_id, g.name AS group_name
       FROM upd LEFT JOIN planorama.groups g ON g.id = upd.group_id`,
    values
  );
  if (rows.length === 0) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const uid = await getSession();
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await query(
    `DELETE FROM planorama.tasks t WHERE t.id = $2 AND ${ACCESS.replaceAll("$UID", "$1")}`,
    [uid, id]
  );
  return NextResponse.json({ ok: true });
}
