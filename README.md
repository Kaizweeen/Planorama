# Planorama

**Plan smarter. Meet better.** A scheduling app for college students (TECHNO100
project, Team Foxtrot) that aligns a group's free time for study sessions,
meetings, and projects. Full-stack: **Next.js 16 + Neon Postgres**,
deployable on Vercel.

## Stack

- **Next.js 16** (App Router, Turbopack, TypeScript).
- **Neon** (Lakebase Postgres), server-side, one connection string. `lib/db.ts`
  uses the `@neondatabase/serverless` HTTP driver on a Neon host — one stateless
  request per query, so there is no pool to keep warm between serverless
  invocations — and falls back to the `pg` driver for a local Postgres.
- **Auth**: email/password **and** "Sign in with Google" (OpenID Connect via
  `jose`), a signed httpOnly session cookie; route protection in `proxy.ts`.
- **UI**: hand-written CSS design system in `app/globals.css`, self-hosted Inter
  + Poppins via `next/font`.

## Quick start

```
npm install
npm run dev        # http://localhost:3200
```

Requires `.env.local` with `DATABASE_URL` (Neon pooled connection) and
`SESSION_SECRET`; add `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` to enable
Google sign-in. Copy [`.env.example`](.env.example), or let the Neon CLI write
them for you:

```
neon link          # links this workspace to the Neon project, pulls its env
```

See [DEPLOY.md](DEPLOY.md) for the schema + Google + Vercel steps.

## What it does

- **Auth** — register / log in / log out with email+password or Google. New
  accounts start **blank**.
- **Groups** — create a group and get a shareable **join code**; others join
  with that code and become real members. Each member taps the dates they're
  free; Planorama highlights where the group **overlaps most**.
- **Tasks** — dated to-dos, separated into **personal** and **group** lists.
  Group tasks are shared with everyone in the group.
- **Calendar** — month / week / day views, populated by your **tasks** (personal
  and group) and **meetings**, on the real current date.
- **Meetings** — pick a group, see the availability heat-map + best times, and
  schedule a meeting that appears on every member's calendar.
- **Dashboard** — today's schedule, upcoming deadlines, group best-time
  suggestions, a mini-calendar, and your task list — all from your real data.
- **Notifications / Settings / Search** — per-user, persisted in Neon.

## Layout

```
app/
  login/  register/            # auth pages (email + Google)
  api/                         # route handlers
    auth/  auth/google/        # register, login, logout, Google OAuth + callback
    groups/  groups/join/  groups/[id]/   # create, join-by-code, availability, leave/delete
    tasks/  meetings/  notifications/  profile/
  dashboard/                   # app shell (layout) + screens
lib/                           # db, session, getUser, google, groups, code, dates, types
components/                    # AppProvider, Sidebar, Topbar, ui, AuthShell, MiniMonth
neon.ts                        # which Neon services the branches have (Postgres only)
schema.sql                     # database schema (planorama.*) — safe to re-run / migrate
reference/planorama-mockup.html  # the original single-file mockup
```
