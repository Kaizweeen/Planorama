-- Planorama web schema. Namespaced under its own `planorama` schema so it can
-- coexist with any other project in the same Supabase database.
-- Safe to run multiple times.

CREATE SCHEMA IF NOT EXISTS planorama;

-- Users / auth (school mock: password stored as-is, no hashing).
CREATE TABLE IF NOT EXISTS planorama.users (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name   VARCHAR(120) NOT NULL,
    email       VARCHAR(160) UNIQUE NOT NULL,
    password    TEXT NOT NULL,
    course      VARCHAR(160) NOT NULL DEFAULT 'BS Management Accounting · 2nd Year',
    week_start  SMALLINT NOT NULL DEFAULT 0,   -- 0 = Sunday, 1 = Monday
    notif_email BOOLEAN NOT NULL DEFAULT true,
    notif_push  BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ DEFAULT now()
);

-- Tasks belong to a user. Due dates are freeform labels to match the deck
-- ("Today", "May 20", "No due date").
CREATE TABLE IF NOT EXISTS planorama.tasks (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE,
    title      VARCHAR(160) NOT NULL,
    due_label  VARCHAR(60) NOT NULL DEFAULT '',
    is_today   BOOLEAN NOT NULL DEFAULT false,
    completed  BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Study / project groups.
CREATE TABLE IF NOT EXISTS planorama.groups (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE,
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(200) NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ DEFAULT now()
);

-- Group members are labels (mock people), not real accounts.
CREATE TABLE IF NOT EXISTS planorama.group_members (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    group_id   BIGINT NOT NULL REFERENCES planorama.groups(id) ON DELETE CASCADE,
    member_key VARCHAR(8) NOT NULL,
    name       VARCHAR(120) NOT NULL,
    is_self    BOOLEAN NOT NULL DEFAULT false,
    sort_order SMALLINT NOT NULL DEFAULT 0
);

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

CREATE TABLE IF NOT EXISTS planorama.meetings (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES planorama.users(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS idx_pl_group_members_grp  ON planorama.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_pl_notifications_user ON planorama.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_pl_meetings_user      ON planorama.meetings(user_id);
