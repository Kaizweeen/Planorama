import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  const { full_name, email, password } = await req.json();

  if (!full_name?.trim() || !email?.trim() || !password) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }

  try {
    // New accounts start blank — no seeded demo data.
    const rows = await query<{ id: number }>(
      "INSERT INTO planorama.users (full_name, email, password) VALUES ($1, $2, $3) RETURNING id",
      [full_name.trim(), email.trim().toLowerCase(), password]
    );
    await createSession(rows[0].id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const err = e as { code?: string };
    if (err.code === "23505") {
      return NextResponse.json({ error: "That email is already registered." }, { status: 409 });
    }
    console.error("register failed:", e);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
