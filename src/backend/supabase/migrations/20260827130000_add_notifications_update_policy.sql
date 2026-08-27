-- Enables mark-as-read (client request, Aug 2026) — notifications previously
-- had no UPDATE policy at all, so read_at could never be set by anyone.
create policy notifications_update on notifications
    for update using (user_id = auth.uid()) with check (user_id = auth.uid());
