# Planorama

**Plan smarter. Meet better.** A scheduling app for college students (TECHNO100
project, Team Foxtrot) that aligns a group's free time for study sessions,
meetings, and projects. This is the full-stack rebuild of the original mockup:
**Next.js 16 + Supabase Postgres**, deployable on Vercel.

## Stack

- **Next.js 16** (App Router, Turbopack, TypeScript) — same version/stack as StudySync.
- **Supabase Postgres** via the `pg` driver (server-side, one connection string).
- **Auth**: signed httpOnly session cookie (`jose`); route protection in `proxy.ts`.
- **UI**: hand-written CSS design system in `app/globals.css` (ported from the deck's mockup), self-hosted Inter + Poppins via `next/font`.

## Quick start

```
npm install
npm run dev        # http://localhost:3200
```

Requires `.env.local` with `DATABASE_URL` (Supabase session pooler) and
`SESSION_SECRET`. See [DEPLOY.md](DEPLOY.md) for the schema + Vercel steps.

## What it does

- **Auth** — register / log in / log out; a new account is seeded with the deck's demo data.
- **Dashboard** — today's schedule, deadlines, mini-calendar, group-meeting suggestions, live task list.
- **Meeting flow** — pick a group → availability matrix (interactive, re-ranks suggestions) → confirm → the meeting is written to the database and appears on the calendar.
- **Calendar** — month / week / day views; classes plus your scheduled meetings.
- **Groups / Tasks / Notifications / Settings** — full CRUD, persisted per user in Supabase.
- **Search** — jump to any task, group, meeting, or screen.

## Layout

```
app/
  login/  register/            # auth pages
  api/                         # route handlers (tasks, groups, notifications, meetings, profile, auth)
  dashboard/                   # app shell (layout) + screens
lib/                           # db, session, getUser, types, deck data, people, seed
components/                    # AppProvider, Sidebar, Topbar, ui, AuthShell
schema.sql                     # Supabase schema (planorama.*)
reference/planorama-mockup.html  # the original single-file mockup
```
