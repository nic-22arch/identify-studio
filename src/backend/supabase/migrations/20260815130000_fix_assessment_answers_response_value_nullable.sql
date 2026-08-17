-- Fix: same root cause as 20260813001106/20260813001544/20260815120000 —
-- assessment_answers pre-existed live (from before multiple_choice support),
-- back when response_value was the only answer column and was NOT NULL.
-- schema.sql has always declared it nullable (multiple_choice answers store
-- selected_option_id instead and leave response_value null), but the
-- baseline `create table if not exists` migration no-op'd on the
-- pre-existing live table, so the stale NOT NULL constraint was never
-- lifted. Every multiple_choice answer submission has been failing with
-- "null value in column response_value violates not-null constraint".

alter table assessment_answers
    alter column response_value drop not null;
