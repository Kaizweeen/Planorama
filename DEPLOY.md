# Deploying Planorama (Next.js + Supabase + Vercel)

This app uses the same stack as StudySync: **Next.js 16** (App Router) with a
**Supabase Postgres** database reached directly via the `pg` driver, and a
signed-cookie session (`jose`). There is no `@supabase/supabase-js` and no
anon key — the server holds one secret connection string.

## 1. Apply the database schema

In the Supabase dashboard → **SQL Editor**, paste the contents of
[`schema.sql`](schema.sql) and run it. It creates a `planorama` schema with
`users`, `tasks`, `groups`, `group_members`, `notifications`, and `meetings`.
It's safe to run more than once and won't touch any other project's tables.

## 2. Environment variables

`.env.local` (already created locally, git-ignored):

```
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres
SESSION_SECRET=<long random string>   # already generated
```

Get `DATABASE_URL` from Supabase → **Project Settings → Database → Connection
string → "Session pooler"** (port 5432). The session pooler works well with
Vercel's serverless functions.

## 3. Run locally

```
npm install
npm run dev        # http://localhost:3200
```

Register a new account → you're seeded with the TECHNO100 deck's demo data
(tasks at 3/8, three groups, five notifications, the June 10 meeting) and land
on the dashboard.

## 4. Deploy to Vercel

**Via the dashboard (recommended):**
1. Push this folder to a GitHub repo.
2. Vercel → **Add New… → Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected). Root directory: the repo root.
4. **Environment Variables** → add `DATABASE_URL` and `SESSION_SECRET` (the same
   values as `.env.local`) for Production (and Preview if you want).
5. **Deploy.** The build command is `next build`; output is auto-detected.

**Via CLI:**
```
npm i -g vercel
vercel                     # link/create the project
vercel env add DATABASE_URL
vercel env add SESSION_SECRET
vercel --prod              # production deploy
```

## Notes

- Route handlers run on the Node runtime (needed for `pg`); the proxy
  (middleware) uses only `jose`, so it stays edge-compatible.
- Passwords are stored as-is (school mock — no hashing), matching the
  StudySync convention. Don't reuse real passwords.
- The mockup that this app was ported from is kept at
  [`reference/planorama-mockup.html`](reference/planorama-mockup.html).
