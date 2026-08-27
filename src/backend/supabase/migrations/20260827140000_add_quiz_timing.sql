-- Timed quizzes (client request, Aug 2026). time_limit_minutes is nullable —
-- untimed quizzes keep working exactly as before. started_at/deadline_at let
-- the server issue an unforgeable deadline the client counts down against.
-- There is no scheduler in this deployment (see ADR-012), so auto-submit is
-- fundamentally client-driven — see docs/03-architecture.md's new ADR for the
-- honest limitations of that.
alter table quizzes add column if not exists time_limit_minutes int;

alter table quiz_submissions add column if not exists started_at timestamptz;
alter table quiz_submissions add column if not exists deadline_at timestamptz;

alter table quiz_submissions drop constraint if exists quiz_submissions_status_check;
alter table quiz_submissions add constraint quiz_submissions_status_check
    check (status in ('in_progress', 'submitted', 'graded', 'expired'));

-- Students previously had no UPDATE policy on their own submissions at all
-- (only ever inserted once, at final submit) — now needed so a student can
-- submit their own in-progress attempt.
create policy quiz_submissions_student_submit on quiz_submissions
    for update using (student_id = auth.uid() and status = 'in_progress')
    with check (student_id = auth.uid());
