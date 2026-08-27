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
