import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { createSession } from "@/lib/session";
import { exchangeCodeForProfile } from "@/lib/google";

// Handles Google's redirect back: verifies state, exchanges the code, then
// links or creates the account and starts a session. New accounts start blank.
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const store = await cookies();
  const savedState = store.get("pl_oauth_state")?.value;
  store.delete("pl_oauth_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }

  try {
    const profile = await exchangeCodeForProfile(code, req.url);

    // 1) Existing Google-linked account?
    let rows = await query<{ id: number }>(
      "SELECT id FROM planorama.users WHERE google_sub = $1",
      [profile.sub]
    );

    // 2) Same email registered with a password? Link Google to it.
    if (rows.length === 0) {
      rows = await query<{ id: number }>(
        `UPDATE planorama.users
           SET google_sub = $1, avatar_url = COALESCE(avatar_url, $2)
         WHERE email = $3 RETURNING id`,
        [profile.sub, profile.picture, profile.email]
      );
    }

    // 3) Brand-new account (blank — no seeded data).
    if (rows.length === 0) {
      rows = await query<{ id: number }>(
        `INSERT INTO planorama.users (full_name, email, google_sub, avatar_url)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [profile.name, profile.email, profile.sub, profile.picture]
      );
    }

    await createSession(rows[0].id);
    return NextResponse.redirect(new URL("/dashboard", origin));
  } catch (e) {
    console.error("google callback failed:", e);
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }
}
