import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { googleAuthUrl, googleConfigured } from "@/lib/google";

// Kicks off "Sign in with Google": sets a short-lived CSRF state cookie and
// redirects the browser to Google's consent screen.
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_unconfigured", origin));
  }

  const state = crypto.randomUUID();
  const store = await cookies();
  store.set("pl_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600, // 10 minutes
  });

  return NextResponse.redirect(googleAuthUrl(req.url, state));
}
