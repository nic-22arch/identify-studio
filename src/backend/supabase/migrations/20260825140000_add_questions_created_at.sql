-- Fix (#76): `questions` had no timestamp column, so list_questions() had no
-- stable ORDER BY and relied on undefined Postgres row order. That let a
-- leftover test row silently land as "the last question" shown to students.
-- Add created_at and backfill existing rows so insertion order is preserved.

alter table questions
    add column if not exists created_at timestamptz not null default now();
