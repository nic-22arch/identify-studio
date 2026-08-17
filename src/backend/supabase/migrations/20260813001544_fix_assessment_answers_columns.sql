-- Same issue as 20260813001106: assessment_answers already existed live with
-- only attempt_id/question_id/response_value, so the hand-written baseline's
-- `create table if not exists` silently skipped adding selected_option_id.

alter table assessment_answers
    add column if not exists selected_option_id text;
