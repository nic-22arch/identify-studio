-- Fix: the hand-written baseline migration (20260812144900) used
-- `create table if not exists questions`, which silently no-ops when the table
-- already exists. A `questions` table already existed live with only
-- id/text/pathway_weights (from before multiple_choice support was added to
-- schema.sql), so question_type/options never landed. Use ALTER instead, which
-- doesn't have that problem.

alter table questions
    add column if not exists question_type text not null default 'likert' check (question_type in ('likert', 'multiple_choice')),
    add column if not exists options jsonb;
