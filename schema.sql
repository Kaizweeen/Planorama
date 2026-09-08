-- Planorama web schema. Namespaced under its own `planorama` schema so it can
-- coexist with any other project in the same Supabase database.
--
-- Safe to run multiple times, and safe to run as an UPGRADE over the original
-- (mockup-era) schema: every table is created IF NOT EXISTS with its final
-- shape, and the ALTER blocks below migrate an existing database forward
-- (adding real Google auth, shared groups with join codes, per-member
-- availability, dated tasks, and personal-vs-group task separation).

CREATE SCHEMA IF NOT EXISTS planorama;

-- ---------------------------------------------------------------------------
-- Users / auth. Supports both email+password and "Sign in with Google".
-- `password` is nullable: Google-only accounts never set one. (Passwords are
-- stored as-is — school project, no hashing. Don't reuse a real password.)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planorama.users (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name   VARCHAR(120) NOT NULL,
    email       VARCHAR(160) UNIQUE NOT NULL,
    password    TEXT,
    google_sub  VARCHAR(48),          -- Google account id ("sub"); null for password users
    avatar_url  TEXT,                 -- profile photo: an uploaded data URL, or a Google photo URL
    course      VARCHAR(160) NOT NULL DEFAULT '',
    week_start  SMALLINT NOT NULL DEFAULT 0,   -- 0 = Sunday, 1 = Monday
    notif_email BOOLEAN NOT NULL DEFAULT true,
    notif_push  BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ DEFAULT now()
);
-- Upgrade an existing users table:
ALTER TABLE planorama.users ALTER COLUMN password DROP NOT NULL;
ALTER TABLE planorama.users ADD COLUMN IF NOT EXISTS google_sub VARCHAR(48);
ALTER TABLE planorama.users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE planorama.users ALTER COLUMN course SET DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS uq_pl_users_google_sub
    ON planorama.users(google_sub) WHERE google_sub IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Study / project groups. Shared across real accounts: the creator owns the
-- group, everyone else joins with the 6-character `join_code`.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planorama.groups (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE, -- creator / owner
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(200) NOT NULL DEFAULT '',
    join_code   VARCHAR(10) UNIQUE,
    created_at  TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE planorama.groups ADD COLUMN IF NOT EXISTS join_code VARCHAR(10);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pl_groups_join_code
    ON planorama.groups(join_code) WHERE join_code IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Group membership — now real users (was mock name labels in the mockup).
-- One row per (group, user); the owner is added as role = 'owner' on create.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planorama.group_members (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    group_id   BIGINT NOT NULL REFERENCES planorama.groups(id) ON DELETE CASCADE,
    user_id    BIGINT REFERENCES planorama.users(id) ON DELETE CASCADE,
    role       VARCHAR(10) NOT NULL DEFAULT 'member',   -- 'owner' | 'member'
    joined_at  TIMESTAMPTZ DEFAULT now()
);
-- Upgrade an existing (mockup-era) group_members table to real membership:
ALTER TABLE planorama.group_members ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES planorama.users(id) ON DELETE CASCADE;
ALTER TABLE planorama.group_members ADD COLUMN IF NOT EXISTS role VARCHAR(10) NOT NULL DEFAULT 'member';
ALTER TABLE planorama.group_members ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE planorama.group_members DROP COLUMN IF EXISTS member_key;
ALTER TABLE planorama.group_members DROP COLUMN IF EXISTS name;
ALTER TABLE planorama.group_members DROP COLUMN IF EXISTS is_self;
ALTER TABLE planorama.group_members DROP COLUMN IF EXISTS sort_order;
CREATE UNIQUE INDEX IF NOT EXISTS uq_pl_group_members_grp_user
    ON planorama.group_members(group_id, user_id);
CREATE INDEX IF NOT EXISTS idx_pl_group_members_user ON planorama.group_members(user_id);

-- ---------------------------------------------------------------------------
-- Per-member availability: the dates a member tapped as "free" for a group.
-- Best-meeting-time suggestions come from where these overlap.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planorama.group_availability (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    group_id   BIGINT NOT NULL REFERENCES planorama.groups(id) ON DELETE CASCADE,
    user_id    BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE,
    avail_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (group_id, user_id, avail_date)
);
CREATE INDEX IF NOT EXISTS idx_pl_group_avail_grp ON planorama.group_availability(group_id);

-- ---------------------------------------------------------------------------
-- Tasks. `group_id` NULL = a personal task; set = a shared group task.
-- `due_date` is a real date (drives the calendar); `due_label`/`is_today`
-- are kept as display helpers derived from it.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planorama.tasks (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE, -- creator
    group_id   BIGINT REFERENCES planorama.groups(id) ON DELETE CASCADE,
    title      VARCHAR(160) NOT NULL,
    due_date   DATE,
    due_label  VARCHAR(60) NOT NULL DEFAULT '',
    is_today   BOOLEAN NOT NULL DEFAULT false,
    completed  BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE planorama.tasks ADD COLUMN IF NOT EXISTS group_id BIGINT REFERENCES planorama.groups(id) ON DELETE CASCADE;
ALTER TABLE planorama.tasks ADD COLUMN IF NOT EXISTS due_date DATE;
CREATE INDEX IF NOT EXISTS idx_pl_tasks_group ON planorama.tasks(group_id);

CREATE TABLE IF NOT EXISTS planorama.notifications (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE,
    tone       VARCHAR(12) NOT NULL DEFAULT 'purple',
    icon       VARCHAR(12) NOT NULL DEFAULT 'spark',
    text       VARCHAR(300) NOT NULL,
    ago        VARCHAR(40) NOT NULL DEFAULT 'Just now',
    unread     BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Meetings scheduled from a group's overlapping availability. Visible to every
-- member of `group_id` (plus the creator). `members` is a JSON array of names.
CREATE TABLE IF NOT EXISTS planorama.meetings (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE, -- creator
    group_id    BIGINT REFERENCES planorama.groups(id) ON DELETE SET NULL,
    title       VARCHAR(160) NOT NULL,
    date_label  VARCHAR(80) NOT NULL,
    time_label  VARCHAR(60) NOT NULL,
    avail_label VARCHAR(60) NOT NULL DEFAULT '',
    y           SMALLINT NOT NULL,
    m           SMALLINT NOT NULL,   -- 0-indexed month
    d           SMALLINT NOT NULL,
    notes       TEXT NOT NULL DEFAULT '',
    members     JSONB NOT NULL DEFAULT '[]',
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pl_tasks_user         ON planorama.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_pl_groups_user        ON planorama.groups(user_id);
CREATE INDEX IF NOT EXISTS idx_pl_notifications_user ON planorama.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_pl_meetings_user      ON planorama.meetings(user_id);
CREATE INDEX IF NOT EXISTS idx_pl_meetings_group     ON planorama.meetings(group_id);
