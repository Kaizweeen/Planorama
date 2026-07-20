# Deploying Planorama (Next.js + Supabase + Vercel)

**Next.js 16** (App Router) with a **Supabase Postgres** database reached
directly via the `pg` driver, and a signed-cookie session (`jose`). Auth is
email/password **and** "Sign in with Google" (OpenID Connect). New accounts
start blank.

## 1. Apply the database schema

In the Supabase dashboard → **SQL Editor**, paste the contents of
[`schema.sql`](schema.sql) and run it. It creates/updates the `planorama`
schema: `users` (now with Google columns), `groups` (with a `join_code`),
`group_members` (real accounts), `group_availability`, dated `tasks` (personal
or group), `notifications`, and `meetings`.

It is **safe to run more than once** and safe to run over the original
mockup-era schema — the `ALTER … IF [NOT] EXISTS` blocks migrate an existing
database forward without touching other projects' tables.

## 2. Environment variables

`.env.local` (git-ignored), and the same values in Vercel → Project Settings →
Environment Variables:

```
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres
SESSION_SECRET=<long random string>

# Optional — enables "Continue with Google" (see step 4). Without these the
# Google button simply shows a "not set up" message; email/password still works.
GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<your-client-secret>

# Optional — only if the app runs behind a proxy that rewrites the host, so the
# OAuth redirect URI is built correctly. Defaults to the request's own origin.
APP_URL=https://your-domain.com
```

`DATABASE_URL` comes from Supabase → **Project Settings → Database → Connection
string → "Session pooler"** (port 5432). Local Postgres (no SSL) is detected
automatically; you can also force it off with `DATABASE_SSL=disable`.

## 3. Run locally

```
npm install
npm run dev        # http://localhost:3200
```

Register a new account (email/password or Google) → you land on an **empty**
dashboard. Create or join a group, mark your availability, add tasks, and
schedule meetings from the group's overlapping free dates.

## 4. Set up "Sign in with Google"

1. Go to **Google Cloud Console → APIs & Services → Credentials**
   (create a project first if you don't have one).
2. Configure the **OAuth consent screen** (External, add your email as a test
   user while it's in "Testing").
3. **Create Credentials → OAuth client ID → Web application.**
4. Under **Authorized redirect URIs**, add the callback URL exactly:
   - Local: `http://localhost:3200/api/auth/google/callback`
   - Production: `https://your-domain.com/api/auth/google/callback`
5. Copy the **Client ID** and **Client secret** into `GOOGLE_CLIENT_ID` /
   `GOOGLE_CLIENT_SECRET` (step 2). Redeploy.

That's it — the "Continue with Google" button on the login and register pages
will now work. First-time Google users get a fresh, blank account; if the
Google email matches an existing password account, the two are linked.

## 5. Deploy to Vercel

**Via the dashboard (recommended):**
1. Push this folder to a GitHub repo.
2. Vercel → **Add New… → Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected). Root directory: the repo root.
4. **Environment Variables** → add `DATABASE_URL`, `SESSION_SECRET`, and (for
   Google) `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, for Production (and
   Preview if you want).
5. **Deploy.** Build command `next build`, output auto-detected.

**Via CLI:**
```
npm i -g vercel
vercel                     # link/create the project
vercel env add DATABASE_URL
vercel env add SESSION_SECRET
vercel env add GOOGLE_CLIENT_ID
vercel env add GOOGLE_CLIENT_SECRET
vercel --prod              # production deploy
```

## Notes

- Route handlers run on the Node runtime (needed for `pg`); the proxy
  (middleware) uses only `jose`, so it stays edge-compatible.
- Passwords are stored as-is (school project — no hashing). Don't reuse a real
  password. Google accounts never store a password.
- The mockup that this app was ported from is kept at
  [`reference/planorama-mockup.html`](reference/planorama-mockup.html).
