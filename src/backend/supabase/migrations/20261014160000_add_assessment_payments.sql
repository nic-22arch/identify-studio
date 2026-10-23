-- IDENTIFY Studio Engine: assessment pricing and manual MoMo verification.
-- Local draft only. Review before applying to Supabase.

create table if not exists public.assessment_prices (
    assessment_type text primary key
        check (assessment_type in ('core', 'shs')),
    price_g numeric(10,2) not null check (price_g > 0),
    updated_at timestamptz not null default now(),
    updated_by uuid references auth.users(id)
);

-- No default prices: an administrator must configure each price.

create table if not exists public.assessment_payments (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references auth.users(id),
    assessment_type text not null
        check (assessment_type in ('core', 'shs')),
    amount_g numeric(10,2) not null check (amount_g > 0),
    payment_method text not null default 'mtn_momo'
        check (payment_method = 'mtn_momo'),
    transaction_reference text not null,
    status text not null default 'pending'
        check (status in ('pending', 'approved', 'rejected')),
    submitted_at timestamptz not null default now(),
    reviewed_at timestamptz,
    reviewed_by uuid references auth.users(id),
    admin_note text,
    unique (payment_method, transaction_reference)
);

alter table public.assessment_prices enable row level security;
alter table public.assessment_payments enable row level security;

create policy assessment_prices_read
    on public.assessment_prices for select
    using (true);

create policy assessment_prices_admin_manage
    on public.assessment_prices for all
    using (public.is_admin())
    with check (public.is_admin());

create policy assessment_payments_read_own_or_admin
    on public.assessment_payments for select
    using (student_id = auth.uid() or public.is_admin());

-- Payment submissions and reviews are performed by the authenticated
-- backend using its service-role client after authorization checks.
-- No direct student insert/update or client delete policy is granted.
create policy assessment_payments_admin_update
    on public.assessment_payments for update
    using (public.is_admin())
    with check (public.is_admin());

-- A verified payment can fund only one assessment attempt.
alter table public.assessment_payments
    add column if not exists used_at timestamptz,
    add column if not exists used_attempt_id uuid;

-- Create an attempt and consume its payment atomically.
create or replace function public.start_paid_assessment(
    p_student_id uuid,
    p_assessment_type text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_payment_id uuid;
    v_attempt_id uuid;
begin
    if p_assessment_type is null or p_assessment_type not in ('core', 'shs') then
        raise exception 'Invalid assessment type';
    end if;

    -- Serialize start requests for this student and assessment type.
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            p_student_id::text || ':' || p_assessment_type,
            0
        )
    );

    -- SHS is available only after a completed core assessment.
    if p_assessment_type = 'shs' and not exists (
        select 1
          from public.assessment_attempts as ca
         where ca.student_id = p_student_id
           and ca.status = 'completed'
    ) then
        raise exception 'Complete the core IDENTIFY assessment before starting SHS'
            using errcode = 'P0001';
    end if;

    -- Resume an existing attempt without consuming another payment.
    if p_assessment_type = 'core' then
        select a.id
          into v_attempt_id
          from public.assessment_attempts as a
         where a.student_id = p_student_id
           and a.status = 'in_progress'
         limit 1;
    else
        select a.id
          into v_attempt_id
          from public.shs_assessment_attempts as a
         where a.student_id = p_student_id
           and a.status = 'in_progress'
         limit 1;
    end if;

    if v_attempt_id is not null then
        select ap.id
          into v_payment_id
          from public.assessment_payments as ap
         where ap.used_attempt_id = v_attempt_id
           and ap.student_id = p_student_id
           and ap.assessment_type = p_assessment_type
           and ap.status = 'approved'
           and ap.used_at is not null
         limit 1;

        if v_payment_id is null then
            raise exception 'Existing in-progress assessment has no valid linked payment';
        end if;

        return pg_catalog.jsonb_build_object(
            'attempt_id', v_attempt_id,
            'payment_id', v_payment_id,
            'assessment_type', p_assessment_type
        );
    end if;

    -- Lock one approved, unused payment for this new attempt.
    select ap.id
      into v_payment_id
      from public.assessment_payments as ap
     where ap.student_id = p_student_id
       and ap.assessment_type = p_assessment_type
       and ap.status = 'approved'
       and ap.used_at is null
     order by ap.reviewed_at desc nulls last, ap.submitted_at desc
     limit 1
     for update skip locked;

    if v_payment_id is null then
        raise exception 'No approved unused payment is available'
            using errcode = 'P0001';
    end if;

    if p_assessment_type = 'core' then
        insert into public.assessment_attempts (student_id, status)
        values (p_student_id, 'in_progress')
        returning id into v_attempt_id;
    else
        insert into public.shs_assessment_attempts (student_id, status)
        values (p_student_id, 'in_progress')
        returning id into v_attempt_id;
    end if;

    update public.assessment_payments
       set used_at = pg_catalog.now(),
           used_attempt_id = v_attempt_id
     where id = v_payment_id;

    return pg_catalog.jsonb_build_object(
        'attempt_id', v_attempt_id,
        'payment_id', v_payment_id,
        'assessment_type', p_assessment_type
    );
end;
$$;

-- Only the trusted backend service may call this function.
revoke all on function public.start_paid_assessment(uuid, text)
    from public, anon, authenticated;
grant execute on function public.start_paid_assessment(uuid, text)
    to service_role;
