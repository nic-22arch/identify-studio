-- Baseline migration (Aug 2026). Captures the schema as it stood in supabase/schema.sql
-- before migrations were adopted (see supabase/schema.sql for the original single-file
-- history). Written by hand rather than via `supabase db pull`, since `db pull`'s shadow-
-- database step requires Docker, which wasn't available when this was set up. All
-- statements are idempotent (`if not exists`) so this is safe to run even against a
-- project where some/all of these tables already exist.
--
-- Identity/roles live in Supabase Auth (auth.users) and are not defined here.

create table if not exists questions (
    id uuid primary key default gen_random_uuid(),
    text text not null,
    question_type text not null default 'likert' check (question_type in ('likert', 'multiple_choice')),
    pathway_weights jsonb not null default '{}'::jsonb, -- e.g. {"smet": 1.0, "creative_art": 0.0, ...}; empty for multiple_choice (weights live per-option below)
    options jsonb -- array of {id, label, pathway_weights} for multiple_choice questions; null for likert
);

create table if not exists assessment_attempts (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references auth.users (id),
    status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
    started_at timestamptz not null default now(),
    completed_at timestamptz
);

create table if not exists assessment_answers (
    attempt_id uuid not null references assessment_attempts (id),
    question_id uuid not null references questions (id),
    response_value numeric check (response_value is null or response_value between 1 and 5), -- likert questions only
    selected_option_id text, -- multiple_choice questions only
    primary key (attempt_id, question_id)
);

create table if not exists assessment_results (
    attempt_id uuid primary key references assessment_attempts (id),
    smet_score numeric not null,
    music_and_movement_score numeric not null,
    academia_score numeric not null,
    creative_art_score numeric not null,
    primary_pathway text not null,
    secondary_strengths text[] not null default '{}',
    computed_at timestamptz not null default now()
);

-- Enrollment domain (FR-005/006/007). Created automatically when an attempt is finalized
-- (see app/services/assessment_service.py::finalize_attempt) — not a separate user action.

create table if not exists enrollments (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references auth.users (id),
    attempt_id uuid not null unique references assessment_attempts (id),
    primary_pathway text not null,
    enrolled_at timestamptz not null default now()
);

create table if not exists enrollment_modules (
    id uuid primary key default gen_random_uuid(),
    enrollment_id uuid not null references enrollments (id),
    module_name text not null,
    module_type text not null check (module_type in ('pathway', 'mandatory')),
    status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed'))
);

-- Parent read-only access (FR-008). Links are created by an admin (see ADR-008).

create table if not exists parent_links (
    id uuid primary key default gen_random_uuid(),
    parent_id uuid not null references auth.users (id),
    student_id uuid not null references auth.users (id),
    created_at timestamptz not null default now(),
    unique (parent_id, student_id)
);

-- Mentor schedule + notes (FR-009/010). Sessions are created by admin scheduling (FR-012);
-- mentors only read/update their own.

create table if not exists mentor_sessions (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references auth.users (id),
    student_id uuid not null references auth.users (id),
    scheduled_at timestamptz not null,
    venue text,
    status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled'))
);

create table if not exists session_notes (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references mentor_sessions (id),
    mentor_id uuid not null references auth.users (id),
    note_text text not null,
    created_at timestamptz not null default now()
);

-- Admin-managed enrollment content catalog (FR-012). Replaces the hardcoded
-- MANDATORY_MODULES/PATHWAY_MODULES dict from ADR-006 — see ADR-010.

create table if not exists program_modules (
    id uuid primary key default gen_random_uuid(),
    pathway text, -- null for mandatory (pathway-agnostic) modules
    module_name text not null,
    module_type text not null check (module_type in ('pathway', 'mandatory'))
);

-- Lessons inside a program module (FR-005 "digital lessons"; FR-012 admin content management).
-- enrollment_lessons per-student instances mirror enrollment_modules and let US-003's
-- "completed vs. upcoming lessons" render.

create table if not exists lessons (
    id uuid primary key default gen_random_uuid(),
    module_id uuid not null references program_modules (id) on delete cascade,
    title text not null,
    content_url text,
    order_index int not null default 0
);

create table if not exists enrollment_lessons (
    id uuid primary key default gen_random_uuid(),
    enrollment_module_id uuid not null references enrollment_modules (id) on delete cascade,
    lesson_id uuid not null references lessons (id),
    title text not null, -- denormalized snapshot at enrollment time, mirroring enrollment_modules.module_name
    status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed'))
);

-- In-app notifications (FR-013). Push/email are placeholder hooks pending provider
-- selection (see ADR-012) — this table is the only real delivery channel for now.

create table if not exists notifications (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id),
    event_type text not null,
    message text not null,
    created_at timestamptz not null default now(),
    read_at timestamptz
);
