create or replace function public.is_admin() returns boolean
    language sql stable
as $$
    select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
