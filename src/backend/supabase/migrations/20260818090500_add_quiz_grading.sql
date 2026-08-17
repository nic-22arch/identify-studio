-- Quiz grading (client request, Aug 2026). Quizzes are admin-authored content tied to a
-- lesson; students submit answers, mentors managing that student (via mentor_links) grade
-- them. Grade fields live on the submission row rather than a separate table, matching the
-- session_notes precedent of one row per event. Retakes are a per-quiz setting
-- (max_attempts, null = unlimited) rather than a global rule, so no unique constraint on
-- (quiz_id, student_id) — full attempt history is kept, attempt_number distinguishes them.

create table if not exists quizzes (
    id uuid primary key default gen_random_uuid(),
    lesson_id uuid not null references lessons (id) on delete cascade,
    title text not null,
    instructions text,
    questions jsonb not null default '[]',
    max_attempts int,
    created_at timestamptz not null default now()
);

create table if not exists quiz_submissions (
    id uuid primary key default gen_random_uuid(),
    quiz_id uuid not null references quizzes (id),
    student_id uuid not null references auth.users (id),
    attempt_number int not null default 1,
    answers jsonb not null default '{}',
    status text not null default 'submitted' check (status in ('submitted', 'graded')),
    score numeric,
    feedback text,
    graded_by uuid references auth.users (id),
    submitted_at timestamptz not null default now(),
    graded_at timestamptz
);

create index if not exists quiz_submissions_lookup_idx
    on quiz_submissions (quiz_id, student_id, attempt_number desc);

alter table quizzes enable row level security;
create policy quizzes_select_any on quizzes for select using (true);
create policy quizzes_admin_write on quizzes for all using (is_admin());

alter table quiz_submissions enable row level security;

create policy quiz_submissions_select on quiz_submissions
    for select using (
        student_id = auth.uid() or is_linked_mentor(student_id)
        or is_linked_parent(student_id) or is_admin()
    );

create policy quiz_submissions_insert on quiz_submissions
    for insert with check (student_id = auth.uid());

create policy quiz_submissions_grade on quiz_submissions
    for update using (is_linked_mentor(student_id) or is_admin())
    with check (is_linked_mentor(student_id) or is_admin());
