-- Turn on Row Level Security everywhere. Until now every table was reachable
-- by the anon key with zero row-level restriction (Supabase's default GRANTs
-- on public schema tables, with RLS never enabled) — the app's only access
-- control was the FastAPI service layer. A recent change papered over the gap
-- by routing most endpoints through the service-role client instead, which
-- bypasses RLS entirely and contradicts ADR-003 ("service-role is reserved
-- for operations the anon key genuinely cannot do"). This migration adds
-- real RLS policies so the anon+JWT client is safe to use everywhere it
-- represents a real end user, and app/dependencies.py::get_supabase_client
-- now attaches the caller's bearer token to PostgREST so auth.uid()/auth.jwt()
-- resolve per request.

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

-- questions / program_modules / lessons / skills: catalog content, readable
-- by anyone (including anonymous — GET /assessments/questions and
-- GET /skills/{pathway} require no auth), admin-writable only.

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

-- assessment_attempts: owning student full access; linked parent / admin read.

alter table assessment_attempts enable row level security;

create policy assessment_attempts_select on assessment_attempts
    for select using (student_id = auth.uid() or is_linked_parent(student_id) or is_admin());

create policy assessment_attempts_insert on assessment_attempts
    for insert with check (student_id = auth.uid());

create policy assessment_attempts_update on assessment_attempts
    for update using (student_id = auth.uid() or is_admin())
    with check (student_id = auth.uid() or is_admin());

-- assessment_answers: owning student only (never read by parent/admin today).

alter table assessment_answers enable row level security;

create policy assessment_answers_owner on assessment_answers
    for all
    using (exists (
        select 1 from assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ))
    with check (exists (
        select 1 from assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ));

-- assessment_results: owning student / linked parent / admin read; the
-- student themself inserts it as part of finalize_attempt.

alter table assessment_results enable row level security;

create policy assessment_results_select on assessment_results
    for select using (exists (
        select 1 from assessment_attempts a
        where a.id = attempt_id
          and (a.student_id = auth.uid() or is_linked_parent(a.student_id) or is_admin())
    ));

create policy assessment_results_insert on assessment_results
    for insert with check (exists (
        select 1 from assessment_attempts a where a.id = attempt_id and a.student_id = auth.uid()
    ));

-- enrollments / enrollment_modules / enrollment_lessons: owning student full
-- access (created by the student's own finalize_attempt call); linked parent
-- and admin read.

alter table enrollments enable row level security;

create policy enrollments_select on enrollments
    for select using (student_id = auth.uid() or is_linked_parent(student_id) or is_admin());

create policy enrollments_insert on enrollments
    for insert with check (student_id = auth.uid());

alter table enrollment_modules enable row level security;

create policy enrollment_modules_select on enrollment_modules
    for select using (exists (
        select 1 from enrollments e
        where e.id = enrollment_id
          and (e.student_id = auth.uid() or is_linked_parent(e.student_id) or is_admin())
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
          and (e.student_id = auth.uid() or is_linked_parent(e.student_id) or is_admin())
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

-- parent_links: the parent reads their own links; only admin creates/manages
-- them (POST /admin/parent-links, ADR-008).

alter table parent_links enable row level security;

create policy parent_links_select on parent_links
    for select using (parent_id = auth.uid() or is_admin());

create policy parent_links_admin_write on parent_links for all using (is_admin());

-- mentor_sessions / session_notes: the owning mentor reads/updates their own;
-- admin has full access (scheduling, in admin_content.py).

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

-- notifications: the owning user reads their own. Self-inserts happen via the
-- caller's own client (e.g. finalize_attempt notifying the student who just
-- submitted); cross-user inserts (e.g. admin rescheduling a mentor session
-- and notifying both mentor and student) are admin-triggered, so also allowed
-- for an admin caller.

alter table notifications enable row level security;

create policy notifications_select on notifications
    for select using (user_id = auth.uid());

create policy notifications_insert on notifications
    for insert with check (user_id = auth.uid() or is_admin());
