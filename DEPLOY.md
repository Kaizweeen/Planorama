# Deploying Planorama (Next.js + Neon + Vercel)

**Next.js 16** (App Router) with a **Neon** (Lakebase Postgres) database, and a
signed-cookie session (`jose`). Auth is email/password **and** "Sign in with
Google" (OpenID Connect). New accounts start blank.

Planorama uses exactly one Neon service — Postgres — and queries it from its own
route handlers, bringing its own auth. It does not use Neon Auth or the Data
API, so [`neon.ts`](neon.ts) does not declare them; if the project has them
enabled for something else, that file leaves them alone. Run the read-only
`neon config plan` before `neon deploy` to see the diff first.

## 1. Connect the project

Install the CLI and link this workspace to the Neon project once. `link` writes
the project/branch ids to a git-ignored `.neon` file and pulls that branch's
environment into `.env.local`:

```
npm i -g neon
neon auth                       # or: export NEON_API_KEY=<key>
neon link
```

Per feature branch, `neon checkout <branch-name>` creates/pins a Neon branch —
an instant copy-on-write clone of the data — and re-pulls its env, so you never
develop against production data.

## 2. Apply the database schema

Run [`schema.sql`](schema.sql) against the branch using the **direct
(unpooled)** connection — schema work should not go through PgBouncer:

```
psql "$DATABASE_URL_UNPOOLED" -f schema.sql
```

(Or paste it into the Neon Console → **SQL Editor**.) It creates/updates the
`planorama` schema: `users` (with Google columns), `groups` (with a
`join_code`), `group_members` (real accounts), `group_availability`, dated
`tasks` (personal or group), `notifications`, and `meetings`.

It is **safe to run more than once** and safe to run over the original
mockup-era schema — the `ALTER … IF [NOT] EXISTS` blocks migrate an existing
database forward without touching other projects' tables.

## 3. Environment variables

`.env.local` (git-ignored) — `neon link` / `neon checkout` write the `DATABASE_*`
values for you; see [`.env.example`](.env.example) for the full list. The same
values go in Vercel → Project Settings → Environment Variables:

```
DATABASE_URL=postgresql://<user>:<password>@ep-<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://<user>:<password>@ep-<endpoint>.<region>.aws.neon.tech/neondb?sslmode=require
SESSION_SECRET=<long random string>

# Optional — enables "Continue with Google" (see step 5). Without these the
# Google button simply shows a "not set up" message; email/password still works.
GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<your-client-secret>

# Optional — only if the app runs behind a proxy that rewrites the host, so the
# OAuth redirect URI is built correctly. Defaults to the request's own origin.
APP_URL=https://your-domain.com
```

`DATABASE_URL` is the **pooled** connection (hostname ends in `-pooler`) — that
is what the app queries with. `DATABASE_URL_UNPOOLED` is the direct one, used
for the schema, migrations, and `pg_dump`; the app never reads it. Both come
from `neon env pull`, or from the Neon Console → **Connect**.

On a `*.neon.tech` host, `lib/db.ts` queries over Neon's HTTP driver; anything
else (a local Postgres) goes through `pg`. Force it either way with
`DATABASE_DRIVER=neon-http|pg`. Local Postgres (no TLS) is detected
automatically; you can also force TLS off with `DATABASE_SSL=disable`.

## 4. Run locally

```
npm install
npm run dev        # http://localhost:3200
```

Register a new account (email/password or Google) → you land on an **empty**
dashboard. Create or join a group, mark your availability, add tasks, and
schedule meetings from the group's overlapping free dates.

## 5. Set up "Sign in with Google"

1. Go to **Google Cloud Console → APIs & Services → Credentials**
   (create a project first if you don't have one).
2. Configure the **OAuth consent screen** (External, add your email as a test
   user while it's in "Testing").
3. **Create Credentials → OAuth client ID → Web application.**
4. Under **Authorized redirect URIs**, add the callback URL exactly:
   - Local: `http://localhost:3200/api/auth/google/callback`
   - Production: `https://your-domain.com/api/auth/google/callback`
5. Copy the **Client ID** and **Client secret** into `GOOGLE_CLIENT_ID` /
   `GOOGLE_CLIENT_SECRET` (step 3). Redeploy.

That's it — the "Continue with Google" button on the login and register pages
will now work. First-time Google users get a fresh, blank account; if the
Google email matches an existing password account, the two are linked.

## 6. Deploy to Vercel

**Via the dashboard (recommended):**
1. Push this folder to a GitHub repo.
2. Vercel → **Add New… → Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected). Root directory: the repo root.
4. **Environment Variables** → add `DATABASE_URL`, `SESSION_SECRET`, and (for
   Google) `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, for Production (and
   Preview if you want).
5. **Deploy.** Build command `next build`, output auto-detected.

The Neon integration on the Vercel Marketplace can manage step 4's `DATABASE_*`
values for you, and give each preview deployment its own Neon branch.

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

- Route handlers run on the Node runtime, because `lib/db.ts` imports `pg` for
  the local-Postgres fallback; the proxy (middleware) uses only `jose`, so it
  stays edge-compatible.
- Neon computes suspend after ~5 minutes idle (scale to zero), so the first
  query after a quiet spell pays a few hundred ms of cold start. That is normal,
  not a bug.
- Passwords are stored as-is (school project — no hashing). Don't reuse a real
  password. Google accounts never store a password.
- The mockup that this app was ported from is kept at
  [`reference/planorama-mockup.html`](reference/planorama-mockup.html).
