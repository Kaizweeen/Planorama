<div align="center">

# Planorama

### Plan smarter. Meet better.

Group scheduling for college students — Planorama lines up everyone's free time
and turns the overlap into a meeting no one has to chase.

<br />

[![Live app](https://img.shields.io/badge/Live%20app-planorama--three.vercel.app-7C3AED?style=for-the-badge&logo=vercel&logoColor=white)](https://planorama-three.vercel.app)

<br />

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://planorama-three.vercel.app)

</div>

---

## Live deployment

**→ [planorama-three.vercel.app](https://planorama-three.vercel.app)**

The app is deployed on Vercel and backed by a live Supabase Postgres database.
Create an account with an email and password, or continue with Google — new
accounts start completely empty, so you see the real product rather than a demo
fixture.

## Overview

Coordinating a group of students is a scheduling problem before it is anything
else: everyone has a different timetable, and the group chat is a poor place to
solve for the intersection. Planorama makes that intersection explicit. Each
member taps the dates they are free, the app aggregates those marks into an
availability heat-map, and the dates with the most overlap become the suggested
meeting times. Booking one writes the meeting to every member's calendar.

Around that core the app carries the rest of a student planner — personal and
shared tasks, a month/week/day calendar, notifications, and per-user settings —
so a group's schedule and an individual's workload live in the same place.

Built as the **TECHNO100** course project by **Team Foxtrot**.

## Features

| Area | What it does |
| :-- | :-- |
| **Accounts** | Email + password or **Sign in with Google** (OpenID Connect). Sessions are signed, httpOnly cookies; route protection runs in the proxy layer. Matching Google and password accounts are linked. |
| **Groups** | Create a group and share its six-character **join code**. Anyone with the code joins as a real member — no invitations to manage. |
| **Availability** | Every member taps the dates they are free. Planorama counts the overlap per date and surfaces where the group converges. |
| **Meetings** | Schedule from the group's best dates. The meeting lands on every member's calendar with the attendee list attached. |
| **Tasks** | Dated to-dos split into **personal** and **group** lists. Group tasks are shared with the whole group. |
| **Calendar** | Month, week, and day views drawn from your real tasks and meetings, anchored to the current date. |
| **Dashboard** | Today's schedule, upcoming deadlines, best-time suggestions, a mini-calendar, and your task list. |
| **Notifications & settings** | Per-user notification feed, profile and course details, week-start preference, and notification toggles — all persisted. |
| **Search** | One box in the top bar over your events, tasks, and groups. |

## Tech stack

| Layer | Choice |
| :-- | :-- |
| Framework | **Next.js 16** — App Router, Turbopack, TypeScript |
| UI | **React 19**, a hand-written CSS design system (`app/globals.css`), self-hosted Inter + Poppins via `next/font` |
| Database | **Supabase Postgres**, queried server-side with the `pg` driver |
| Auth | Signed-cookie sessions and Google OIDC via `jose` |
| Hosting | **Vercel** — [planorama-three.vercel.app](https://planorama-three.vercel.app) |

Route handlers run on the Node runtime because they use `pg`; the proxy
(`proxy.ts`, the Next.js 16 successor to middleware) only touches `jose`, so it
stays edge-compatible.

## Getting started

### Prerequisites

- **Node.js 20+** and npm
- A **Supabase** project (or any Postgres instance)

### 1. Install

```bash
git clone https://github.com/Kaizweeen/Planorama.git
cd Planorama
npm install
```

### 2. Create the database schema

In the Supabase dashboard open **SQL Editor**, paste [`schema.sql`](schema.sql),
and run it. It creates the `planorama` schema — `users`, `groups`,
`group_members`, `group_availability`, `tasks`, `notifications`, and `meetings`
— and is safe to re-run: every statement migrates an existing database forward
instead of recreating it.

### 3. Configure the environment

Create `.env.local` in the project root:

```bash
# Required
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres
SESSION_SECRET=<a long random string>

# Optional — enables "Continue with Google"
GOOGLE_CLIENT_ID=<your-client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<your-client-secret>
```

`DATABASE_URL` is the **Session pooler** string from Supabase → *Project
Settings → Database → Connection string* (port 5432). Local Postgres is
detected automatically and connects without SSL; `DATABASE_SSL=disable` forces
that off explicitly. Without the Google variables the Google button reports that
it is not configured, and email/password sign-in continues to work.

### 4. Run

```bash
npm run dev     # http://localhost:3200
```

| Script | Purpose |
| :-- | :-- |
| `npm run dev` | Development server on port 3200 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build on port 3200 |

## Project structure

```
app/
  login/  register/                  # auth screens (email + Google)
  dashboard/                         # app shell (layout) + screens
    calendar/  groups/  tasks/  meetings/new/  notifications/  settings/
  api/                               # route handlers
    auth/  auth/google/              # register, login, logout, OAuth + callback
    groups/  groups/join/  groups/[id]/
    tasks/  meetings/  notifications/  profile/
components/                          # AppProvider, Sidebar, Topbar, ui, AuthShell, MiniMonth
lib/                                 # db, session, getUser, google, groups, code, dates, types
proxy.ts                             # session check + route protection
schema.sql                           # Supabase schema (planorama.*) — idempotent
reference/planorama-mockup.html      # the original single-file mockup
```

## Deployment

The project is deployed on Vercel at
**[planorama-three.vercel.app](https://planorama-three.vercel.app)**; pushes to
`main` deploy automatically.

To deploy your own copy, import the repository at **Vercel → Add New… →
Project** (the Next.js preset is detected automatically), add `DATABASE_URL`,
`SESSION_SECRET`, and the two Google variables under *Environment Variables*,
and deploy. [**DEPLOY.md**](DEPLOY.md) covers the full walkthrough, including
the Google Cloud Console setup and the exact OAuth redirect URIs to register.

## Security notice

> [!WARNING]
> Passwords are stored **without hashing**. This is a coursework project and
> that shortcut is deliberate, but it means you should never sign up with a
> password you use anywhere else. Google accounts never store a password at all.

## Credits

Planorama was built for **TECHNO100** by **Team Foxtrot**. The original
single-file mockup the app was ported from is preserved at
[`reference/planorama-mockup.html`](reference/planorama-mockup.html).
