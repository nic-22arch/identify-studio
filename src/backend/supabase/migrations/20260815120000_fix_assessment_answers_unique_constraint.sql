-- Fix: assessment_answers pre-existed live (see 20260813001544) without the
-- baseline migration's `primary key (attempt_id, question_id)`, since
-- `create table if not exists` no-ops on a pre-existing table.
-- submit_answers() now does `.upsert(rows, on_conflict="attempt_id,question_id")`
-- (to stop resubmitted answers from duplicating), which requires a real
-- unique/exclusion constraint on those columns — without it, Postgres raises
-- "no unique or exclusion constraint matching the ON CONFLICT specification"
-- on every submission, which the API surfaces as a 500.

-- De-duplicate first, in case any duplicate (attempt_id, question_id) rows
-- were inserted live before this fix (safe no-op if there are none).
delete from assessment_answers a using assessment_answers b
where a.attempt_id = b.attempt_id
  and a.question_id = b.question_id
  and a.ctid < b.ctid;

do $$
begin
    if not exists (
        select 1 from pg_constraint where conname = 'assessment_answers_attempt_question_key'
    ) then
        alter table assessment_answers
            add constraint assessment_answers_attempt_question_key unique (attempt_id, question_id);
    end if;
end $$;
