-- Upcoming-session reminders (#37): tracks whether a session's reminder
-- notification has already been sent, so a periodically re-run job doesn't
-- notify mentor/student twice for the same session.

alter table mentor_sessions
    add column if not exists reminder_sent_at timestamptz;
