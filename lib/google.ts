// Google "Sign in with Google" (OpenID Connect, authorization-code flow).
//
// Configure with two env vars — get them from Google Cloud Console →
// APIs & Services → Credentials → OAuth client ID (type: Web application):
//   GOOGLE_CLIENT_ID
//   GOOGLE_CLIENT_SECRET
// and register this exact redirect URI on that client:
//   <your app origin>/api/auth/google/callback
// (e.g. http://localhost:3200/api/auth/google/callback for local dev).
//
// The origin is taken from the incoming request; set APP_URL to override it
// if the app sits behind a proxy that rewrites the host.

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function appBaseUrl(reqUrl: string): string {
  const fromEnv = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  return (fromEnv || new URL(reqUrl).origin).replace(/\/$/, "");
}

export function googleRedirectUri(reqUrl: string): string {
  return `${appBaseUrl(reqUrl)}/api/auth/google/callback`;
}

export function googleAuthUrl(reqUrl: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(reqUrl),
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

// Exchange the auth code for tokens and verify the returned id_token against
// Google's public keys, returning the verified profile.
export async function exchangeCodeForProfile(code: string, reqUrl: string): Promise<GoogleProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(reqUrl),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google token exchange failed (${tokenRes.status})`);
  }
  const tokens = (await tokenRes.json()) as { id_token?: string };
  if (!tokens.id_token) throw new Error("Google did not return an id_token");

  // Verify the id_token signature + claims with jose.
  const { jwtVerify, createRemoteJWKSet } = await import("jose");
  const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
  const { payload } = await jwtVerify(tokens.id_token, JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const email = typeof payload.email === "string" ? payload.email : "";
  if (!email) throw new Error("Google profile is missing an email");
  return {
    sub: String(payload.sub),
    email: email.toLowerCase(),
    name: typeof payload.name === "string" && payload.name.trim() ? payload.name : email.split("@")[0],
    picture: typeof payload.picture === "string" ? payload.picture : null,
  };
}
