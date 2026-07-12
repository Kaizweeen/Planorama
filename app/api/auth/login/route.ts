import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password } = await req.json();

  if (!email?.trim() || !password) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  try {
    const rows = await query<{ id: number }>(
      "SELECT id FROM planorama.users WHERE email = $1 AND password = $2",
      [email.trim().toLowerCase(), password]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    await createSession(rows[0].id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("login failed:", e);
    return NextResponse.json({ error: "Could not reach the database." }, { status: 500 });
  }
}
