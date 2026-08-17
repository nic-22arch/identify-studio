-- Mentor read-only access to the students they manage (mirrors parent_links).
-- Links are created by an admin, not derived from session history.

create table if not exists mentor_links (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references auth.users (id),
    student_id uuid not null references auth.users (id),
    created_at timestamptz not null default now(),
    unique (mentor_id, student_id)
);

create or replace function public.is_linked_mentor(target_student uuid) returns boolean
    language sql stable
as $$
    select exists (
        select 1 from mentor_links
        where mentor_id = auth.uid() and student_id = target_student
    );
$$;

alter table mentor_links enable row level security;

create policy mentor_links_select on mentor_links
    for select using (mentor_id = auth.uid() or is_admin());

create policy mentor_links_admin_write on mentor_links for all using (is_admin());

-- Extend the existing student-data SELECT policies so a mentor can see the same
-- dashboard shape a parent already can, for students they manage.

drop policy if exists assessment_attempts_select on assessment_attempts;
create policy assessment_attempts_select on assessment_attempts
    for select using (
        student_id = auth.uid() or is_linked_parent(student_id) or is_linked_mentor(student_id) or is_admin()
    );

drop policy if exists assessment_results_select on assessment_results;
create policy assessment_results_select on assessment_results
    for select using (exists (
        select 1 from assessment_attempts a
        where a.id = attempt_id
          and (
            a.student_id = auth.uid() or is_linked_parent(a.student_id)
            or is_linked_mentor(a.student_id) or is_admin()
          )
    ));

drop policy if exists enrollments_select on enrollments;
create policy enrollments_select on enrollments
    for select using (
        student_id = auth.uid() or is_linked_parent(student_id) or is_linked_mentor(student_id) or is_admin()
    );

drop policy if exists enrollment_modules_select on enrollment_modules;
create policy enrollment_modules_select on enrollment_modules
    for select using (exists (
        select 1 from enrollments e
        where e.id = enrollment_id
          and (
            e.student_id = auth.uid() or is_linked_parent(e.student_id)
            or is_linked_mentor(e.student_id) or is_admin()
          )
    ));

drop policy if exists enrollment_lessons_select on enrollment_lessons;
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
