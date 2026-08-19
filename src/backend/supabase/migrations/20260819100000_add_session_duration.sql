-- Support variable session durations in the double-booking check (#36).
-- Default matches the fixed 60-minute assumption every existing row was scheduled under.

alter table mentor_sessions
    add column if not exists duration_minutes integer not null default 60;
