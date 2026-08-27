-- Identify Studio Engine assessment domain schema (FR-002/003/004).
-- Apply against a real Supabase project's SQL editor once one exists (see docs/03-architecture.md, Section 2).
-- Identity/roles live in Supabase Auth (auth.users) and are not defined here.

create table if not exists questions (
    id uuid primary key default gen_random_uuid(),
    text text not null,
    question_type text not null default 'likert' check (question_type in ('likert', 'multiple_choice')),
    pathway_weights jsonb not null default '{}'::jsonb, -- e.g. {"smet": 1.0, "creative_art": 0.0, ...}; empty for multiple_choice (weights live per-option below)
    options jsonb, -- array of {id, label, pathway_weights} for multiple_choice questions; null for likert
    created_at timestamptz not null default now() -- #76: list_questions() orders by this so row order is deterministic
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

-- Mentor read-only access to the students they manage (mirrors parent_links). Links are
-- created by an admin, not derived from session history.

create table if not exists mentor_links (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references auth.users (id),
    student_id uuid not null references auth.users (id),
    created_at timestamptz not null default now(),
    unique (mentor_id, student_id)
);

-- Mentor schedule + notes (FR-009/010). Sessions are created by admin scheduling (FR-012);
-- mentors only read/update their own.

create table if not exists mentor_sessions (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references auth.users (id),
    student_id uuid not null references auth.users (id),
    scheduled_at timestamptz not null,
    venue text,
    duration_minutes integer not null default 60,
    status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
    reminder_sent_at timestamptz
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

-- Skills Development content (client request, Aug 2026). Core skills are
-- pathway-agnostic (pathway = null, skill_type = null); pathway skills are
-- split into hard/soft per the client's framing. Admin-editable, same pattern
-- as program_modules/lessons (ADR-010).

create table if not exists skills (
    id uuid primary key default gen_random_uuid(),
    pathway text, -- null for core (pathway-agnostic) skills
    skill_type text check (skill_type in ('hard', 'soft')), -- null for core skills
    skill_name text not null,
    order_index int not null default 0,
    constraint skills_pathway_requires_type check (
        (pathway is null and skill_type is null) or (pathway is not null and skill_type is not null)
    )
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
    questions jsonb not null default '[]', -- [{id, prompt, question_type: short_answer|multiple_choice, options?: [{id,label}]}]
    max_attempts int, -- null = unlimited retakes
    time_limit_minutes int, -- null = untimed (client request, Aug 2026)
    created_at timestamptz not null default now()
);

-- status: in_progress (attempt started, not yet submitted) -> submitted -> graded,
-- or in_progress -> expired (deadline passed, never submitted; see
-- quiz_service.expire_abandoned_attempts). Timed-quiz support, Aug 2026.
create table if not exists quiz_submissions (
    id uuid primary key default gen_random_uuid(),
    quiz_id uuid not null references quizzes (id),
    student_id uuid not null references auth.users (id),
    attempt_number int not null default 1,
    answers jsonb not null default '{}', -- {question_id: answer_text_or_option_id}
    status text not null default 'submitted'
        check (status in ('in_progress', 'submitted', 'graded', 'expired')),
    score numeric,
    feedback text,
    graded_by uuid references auth.users (id),
    started_at timestamptz,
    deadline_at timestamptz, -- null = untimed attempt
    submitted_at timestamptz not null default now(),
    graded_at timestamptz
);

create index if not exists quiz_submissions_lookup_idx
    on quiz_submissions (quiz_id, student_id, attempt_number desc);

-- Assignments (client request, Aug 2026): a richer, per-student-targeted
-- sibling to quizzes — mentor-authored, assigned to specific students (not
-- curriculum-wide like quizzes), with file attachments both ways. Storage
-- bucket is private (see app/main.py's lifespan), unlike the public avatars
-- bucket, since this is schoolwork belonging to minors (NFR-005) — reads go
-- through a short-lived signed URL, not a permanent public one.

create table if not exists assignments (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references auth.users (id),
    title text not null,
    instructions text,
    rubric text, -- free text, not structured multi-criterion scoring (matches quiz grading's shape)
    due_date timestamptz not null,
    created_at timestamptz not null default now()
);

create table if not exists assignment_targets (
    id uuid primary key default gen_random_uuid(),
    assignment_id uuid not null references assignments (id) on delete cascade,
    student_id uuid not null references auth.users (id),
    created_at timestamptz not null default now(),
    unique (assignment_id, student_id)
);

create table if not exists assignment_attachments (
    id uuid primary key default gen_random_uuid(),
    assignment_id uuid not null references assignments (id) on delete cascade,
    file_path text not null,
    file_name text not null,
    content_type text,
    uploaded_at timestamptz not null default now()
);

-- Single current submission per student per assignment — assignments aren't
-- retake-based like quizzes, so resubmission (pre-grading) is an upsert
-- rather than a new attempt row.
create table if not exists assignment_submissions (
    id uuid primary key default gen_random_uuid(),
    assignment_id uuid not null references assignments (id) on delete cascade,
    student_id uuid not null references auth.users (id),
    status text not null default 'submitted' check (status in ('submitted', 'graded')),
    score numeric,
    feedback text,
    graded_by uuid references auth.users (id),
    submitted_at timestamptz not null default now(),
    graded_at timestamptz,
    unique (assignment_id, student_id)
);

create table if not exists assignment_submission_attachments (
    id uuid primary key default gen_random_uuid(),
    submission_id uuid not null references assignment_submissions (id) on delete cascade,
    file_path text not null,
    file_name text not null,
    content_type text,
    uploaded_at timestamptz not null default now()
);

-- Row Level Security (see migrations/20260817120000_enable_rls.sql for the
-- full rationale). The anon+JWT client is authorized per-row from here on;
-- app/dependencies.py::get_supabase_client attaches the caller's bearer token
-- to PostgREST so auth.uid()/auth.jwt() resolve correctly.

create or replace function public.is_admin() returns boolean
    language sql stable
as $$
    select coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false);
$$;

create or replace function public.is_linked_parent(target_student uuid) returns boolean
    language sql stable
as $$
    select exists (
        select 1 from parent_links
        where parent_id = auth.uid() and student_id = target_student
    );
$$;

create or replace function public.is_linked_mentor(target_student uuid) returns boolean
    language sql stable
as $$
    select exists (
        select 1 from mentor_links
        where mentor_id = auth.uid() and student_id = target_student
    );
$$;

alter table questions enable row level security;
create policy questions_select_any on questions for select using (true);
create policy questions_admin_write on questions for all using (is_admin());

alter table program_modules enable row level security;
create policy program_modules_select_any on program_modules for select using (true);
create policy program_modules_admin_write on program_modules for all using (is_admin());

alter table lessons enable row level security;
create policy lessons_select_any on lessons for select using (true);
create policy lessons_admin_write on lessons for all using (is_admin());

alter table skills enable row level security;
create policy skills_select_any on skills for select using (true);
create policy skills_admin_write on skills for all using (is_admin());

alter table assessment_attempts enable row level security;

create policy assessment_attempts_select on assessment_attempts
    for select using (
        student_id = auth.uid() or is_linked_parent(student_id) or is_linked_mentor(student_id) or is_admin()
    );

create policy assessment_attempts_insert on assessment_attempts
    for insert with check (student_id = auth.uid());

create policy assessment_attempts_update on assessment_attempts
    for update using (student_id = auth.uid() or is_admin())
    with check (student_id = auth.uid() or is_admin());

alter table assessment_answers enable row level security;

create policy assessment_answers_owner on assessment_answers
    for all
    using (exists (
        select 1 from assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ))
    with check (exists (
        select 1 from assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ));

alter table assessment_results enable row level security;

create policy assessment_results_select on assessment_results
    for select using (exists (
        select 1 from assessment_attempts a
        where a.id = attempt_id
          and (
            a.student_id = auth.uid() or is_linked_parent(a.student_id)
            or is_linked_mentor(a.student_id) or is_admin()
          )
    ));

create policy assessment_results_insert on assessment_results
    for insert with check (exists (
        select 1 from assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ));

-- Lets an admin correct a student's stored assessment result (pathway scores,
-- primary pathway, secondary strengths) after the fact.
create policy assessment_results_admin_update on assessment_results
    for update using (is_admin()) with check (is_admin());

alter table enrollments enable row level security;

create policy enrollments_select on enrollments
    for select using (
        student_id = auth.uid() or is_linked_parent(student_id) or is_linked_mentor(student_id) or is_admin()
    );

create policy enrollments_insert on enrollments
    for insert with check (student_id = auth.uid());

alter table enrollment_modules enable row level security;

create policy enrollment_modules_select on enrollment_modules
    for select using (exists (
        select 1 from enrollments e
        where e.id = enrollment_id
          and (
            e.student_id = auth.uid() or is_linked_parent(e.student_id)
            or is_linked_mentor(e.student_id) or is_admin()
          )
    ));

create policy enrollment_modules_insert on enrollment_modules
    for insert with check (exists (
        select 1 from enrollments e where e.id = enrollment_id and e.student_id = auth.uid()
    ));

create policy enrollment_modules_update on enrollment_modules
    for update using (exists (
        select 1 from enrollments e where e.id = enrollment_id and e.student_id = auth.uid()
    ))
    with check (exists (
        select 1 from enrollments e where e.id = enrollment_id and e.student_id = auth.uid()
    ));

alter table enrollment_lessons enable row level security;

create policy enrollment_lessons_select on enrollment_lessons
    for select using (exists (
        select 1 from enrollment_modules em
        join enrollments e on e.id = em.enrollment_id
        where em.id = enrollment_module_id
          and (
            e.student_id = auth.uid() or is_linked_parent(e.student_id)
            or is_linked_mentor(e.student_id) or is_admin()
          )
    ));

create policy enrollment_lessons_insert on enrollment_lessons
    for insert with check (exists (
        select 1 from enrollment_modules em
        join enrollments e on e.id = em.enrollment_id
        where em.id = enrollment_module_id and e.student_id = auth.uid()
    ));

create policy enrollment_lessons_update on enrollment_lessons
    for update using (exists (
        select 1 from enrollment_modules em
        join enrollments e on e.id = em.enrollment_id
        where em.id = enrollment_module_id and e.student_id = auth.uid()
    ))
    with check (exists (
        select 1 from enrollment_modules em
        join enrollments e on e.id = em.enrollment_id
        where em.id = enrollment_module_id and e.student_id = auth.uid()
    ));

alter table parent_links enable row level security;

create policy parent_links_select on parent_links
    for select using (parent_id = auth.uid() or is_admin());

create policy parent_links_admin_write on parent_links for all using (is_admin());

alter table mentor_links enable row level security;

create policy mentor_links_select on mentor_links
    for select using (mentor_id = auth.uid() or is_admin());

create policy mentor_links_admin_write on mentor_links for all using (is_admin());

alter table mentor_sessions enable row level security;

create policy mentor_sessions_select on mentor_sessions
    for select using (mentor_id = auth.uid() or is_admin());

create policy mentor_sessions_update on mentor_sessions
    for update using (mentor_id = auth.uid() or is_admin())
    with check (mentor_id = auth.uid() or is_admin());

create policy mentor_sessions_admin_write on mentor_sessions for all using (is_admin());

alter table session_notes enable row level security;

create policy session_notes_select on session_notes
    for select using (mentor_id = auth.uid() or is_admin());

create policy session_notes_insert on session_notes
    for insert with check (mentor_id = auth.uid() or is_admin());

alter table notifications enable row level security;

create policy notifications_select on notifications
    for select using (user_id = auth.uid());

create policy notifications_insert on notifications
    for insert with check (user_id = auth.uid() or is_admin());

-- Enables mark-as-read — notifications previously had no UPDATE policy at all.
create policy notifications_update on notifications
    for update using (user_id = auth.uid()) with check (user_id = auth.uid());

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

-- Students previously had no UPDATE policy on their own submissions at all
-- (only ever inserted once, at final submit) — now needed so a student can
-- submit their own in-progress attempt (timed quizzes, Aug 2026).
create policy quiz_submissions_student_submit on quiz_submissions
    for update using (student_id = auth.uid() and status = 'in_progress')
    with check (student_id = auth.uid());

alter table assignments enable row level security;

create policy assignments_select on assignments
    for select using (
        mentor_id = auth.uid() or is_admin()
        or exists (
            select 1 from assignment_targets t
            where t.assignment_id = assignments.id and t.student_id = auth.uid()
        )
    );

create policy assignments_write on assignments
    for all using (mentor_id = auth.uid() or is_admin())
    with check (mentor_id = auth.uid() or is_admin());

alter table assignment_targets enable row level security;

create policy assignment_targets_select on assignment_targets
    for select using (
        student_id = auth.uid() or is_admin()
        or exists (
            select 1 from assignments a
            where a.id = assignment_targets.assignment_id and a.mentor_id = auth.uid()
        )
    );

create policy assignment_targets_write on assignment_targets
    for all using (
        is_admin()
        or exists (
            select 1 from assignments a
            where a.id = assignment_targets.assignment_id and a.mentor_id = auth.uid()
        )
    );

alter table assignment_attachments enable row level security;

create policy assignment_attachments_select on assignment_attachments
    for select using (
        is_admin()
        or exists (
            select 1 from assignments a
            where a.id = assignment_attachments.assignment_id and a.mentor_id = auth.uid()
        )
        or exists (
            select 1 from assignment_targets t
            where t.assignment_id = assignment_attachments.assignment_id and t.student_id = auth.uid()
        )
    );

create policy assignment_attachments_write on assignment_attachments
    for all using (
        is_admin()
        or exists (
            select 1 from assignments a
            where a.id = assignment_attachments.assignment_id and a.mentor_id = auth.uid()
        )
    );

alter table assignment_submissions enable row level security;

create policy assignment_submissions_select on assignment_submissions
    for select using (
        student_id = auth.uid() or is_admin() or is_linked_parent(student_id)
        or exists (
            select 1 from assignments a
            where a.id = assignment_submissions.assignment_id and a.mentor_id = auth.uid()
        )
    );

create policy assignment_submissions_insert on assignment_submissions
    for insert with check (
        student_id = auth.uid()
        and exists (
            select 1 from assignment_targets t
            where t.assignment_id = assignment_submissions.assignment_id and t.student_id = auth.uid()
        )
    );

create policy assignment_submissions_student_update on assignment_submissions
    for update using (student_id = auth.uid() and status = 'submitted')
    with check (student_id = auth.uid());

create policy assignment_submissions_grade on assignment_submissions
    for update using (
        is_admin()
        or exists (
            select 1 from assignments a
            where a.id = assignment_submissions.assignment_id and a.mentor_id = auth.uid()
        )
    )
    with check (
        is_admin()
        or exists (
            select 1 from assignments a
            where a.id = assignment_submissions.assignment_id and a.mentor_id = auth.uid()
        )
    );

alter table assignment_submission_attachments enable row level security;

create policy assignment_submission_attachments_select on assignment_submission_attachments
    for select using (
        is_admin()
        or exists (
            select 1 from assignment_submissions s
            join assignments a on a.id = s.assignment_id
            where s.id = assignment_submission_attachments.submission_id
              and (s.student_id = auth.uid() or a.mentor_id = auth.uid())
        )
    );

create policy assignment_submission_attachments_write on assignment_submission_attachments
    for all using (
        exists (
            select 1 from assignment_submissions s
            where s.id = assignment_submission_attachments.submission_id
              and s.student_id = auth.uid() and s.status = 'submitted'
        )
    );
