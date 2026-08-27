-- SHS Course Pathway assessment (#75) — a second, separate diagnostic from the
-- core IDENTIFY assessment, recommending one of six SHS elective programmes.
-- Parallel table set rather than generalizing assessment_* (which hardcodes
-- one column per pathway) so this can't destabilize the core assessment flow.
-- Same ownership/RLS shape as assessment_attempts/assessment_answers/
-- assessment_results, reusing is_admin()/is_linked_parent()/is_linked_mentor()
-- from the existing RLS migrations.

create table if not exists shs_questions (
    id uuid primary key default gen_random_uuid(),
    text text not null,
    question_type text not null default 'likert' check (question_type in ('likert', 'multiple_choice')),
    track_weights jsonb not null default '{}'::jsonb,
    options jsonb,
    created_at timestamptz not null default now()
);

create table if not exists shs_assessment_attempts (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references auth.users (id),
    status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
    started_at timestamptz not null default now(),
    completed_at timestamptz
);

create table if not exists shs_assessment_answers (
    attempt_id uuid not null references shs_assessment_attempts (id),
    question_id uuid not null references shs_questions (id),
    response_value numeric,
    selected_option_id text,
    primary key (attempt_id, question_id)
);

create table if not exists shs_assessment_results (
    attempt_id uuid primary key references shs_assessment_attempts (id),
    investigator_score numeric not null,
    thinker_score numeric not null,
    entrepreneur_score numeric not null,
    builder_score numeric not null,
    practical_creator_score numeric not null,
    artist_score numeric not null,
    primary_track text not null,
    secondary_strengths text[] not null default '{}',
    computed_at timestamptz not null default now()
);

alter table shs_questions enable row level security;
create policy shs_questions_select_any on shs_questions for select using (true);
create policy shs_questions_admin_write on shs_questions for all using (is_admin());

alter table shs_assessment_attempts enable row level security;

create policy shs_assessment_attempts_select on shs_assessment_attempts
    for select using (
        student_id = auth.uid() or is_linked_parent(student_id) or is_linked_mentor(student_id) or is_admin()
    );

create policy shs_assessment_attempts_insert on shs_assessment_attempts
    for insert with check (student_id = auth.uid());

create policy shs_assessment_attempts_update on shs_assessment_attempts
    for update using (student_id = auth.uid() or is_admin())
    with check (student_id = auth.uid() or is_admin());

alter table shs_assessment_answers enable row level security;

create policy shs_assessment_answers_owner on shs_assessment_answers
    for all
    using (exists (
        select 1 from shs_assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ))
    with check (exists (
        select 1 from shs_assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ));

alter table shs_assessment_results enable row level security;

create policy shs_assessment_results_select on shs_assessment_results
    for select using (exists (
        select 1 from shs_assessment_attempts a
        where a.id = attempt_id
          and (
            a.student_id = auth.uid() or is_linked_parent(a.student_id)
            or is_linked_mentor(a.student_id) or is_admin()
          )
    ));

create policy shs_assessment_results_insert on shs_assessment_results
    for insert with check (exists (
        select 1 from shs_assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ));
