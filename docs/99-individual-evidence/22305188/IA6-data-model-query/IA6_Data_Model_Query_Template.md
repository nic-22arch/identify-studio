# IA6 - Data Model, Query and State Walkthrough

## Student details

- Name: Richmond Kweku Korsah
- Student ID: 22305188
- Team name: Cache Crew
- Team project title: IDENTIFYHub
- Individual GitHub repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia6-data-model-query-and-state-walkthrough-richmondkorsah
- Team project repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Related team GitHub issue URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/39

## 1. Selected feature

I picked the part of IDENTIFYHub where a student finishes the IDENTIFY Assessment and the system turns their answers into a pathway recommendation. On the backend this is the `POST /api/v1/assessments/{attempt_id}/submit` endpoint, which calls `assessment_service.finalize_attempt()` in `src/backend/app/services/assessment_service.py`. Once a student has answered every question, this function pulls their stored answers, works out a percentage for each of the four IDENTIFY Studio pathways (SMET, Music & Creative Arts, Movement, Academic Excellence), decides on a primary pathway plus any secondary strengths, saves the result, and flips the attempt to completed.

I went with this one over the others because it's the step everything downstream (dashboard, enrollment, the parent view) relies on. If the data model or the order the writes happen in is wrong here, the recommendation a student sees is wrong too, so it felt like the most useful place to actually dig into the schema and the write sequence rather than something more surface-level like a login form.

## 2. Requirement and user story

- Related requirement: FR-002 (present the assessment and record responses), FR-003 (score each pathway as a percentage), FR-004 (recommend a primary pathway and show secondary strengths).
- User story: US-001 - As a student, I want to take the IDENTIFY Assessment, so that I can discover my primary talent pathway.
- Acceptance criteria: Given a logged-in student with no prior completed assessment, when they finish all sections, then the system stores their responses and generates pathway scores. US-002's criteria adds that the primary pathway has to be clearly marked, not just listed alongside the others, which is what `primary_pathway` in the result is for.

## 3. Entities and attributes

| Entity | Purpose | Key attributes | Data types | Key/identifier |
|---|---|---|---|---|
| Student (`auth.users`, Supabase Auth) | Identifies the person taking the assessment | `id`, `email`, `full_name` (in `user_metadata`), `role` | UUID, string, string, enum (student/parent/mentor/admin) | `id` (PK) |
| Question (`questions`) | One assessment item and how it scores against each pathway | `id`, `text`, `pathway_weights` | string/UUID, text, JSONB (map of pathway → weight) | `id` (PK) |
| AssessmentAttempt (`assessment_attempts`) | One run of the assessment by one student | `id`, `student_id`, `status`, `started_at`, `completed_at` | UUID, UUID (FK), enum (`in_progress`/`completed`), timestamp, timestamp (nullable) | `id` (PK); `student_id` (FK → `auth.users.id`) |
| AssessmentAnswer (`assessment_answers`) | One student's response to one question within one attempt | `attempt_id`, `question_id`, `response_value` | UUID (FK), string/UUID (FK), numeric (1–5, Likert) | composite (`attempt_id`, `question_id`) |
| AssessmentResult (`assessment_results`) | The scored, final outcome of one completed attempt | `attempt_id`, `smet_score`, `music_creative_arts_score`, `movement_score`, `academic_excellence_score`, `primary_pathway`, `secondary_strengths`, `computed_at` | UUID (PK/FK), float ×4, enum, array of enum, timestamp | `attempt_id` (PK, FK → `assessment_attempts.id`) |

## 4. Relationships and cardinality

Student to AssessmentAttempt is one-to-many: a student can start more than one attempt over time (a retake, say), but each attempt row points back to exactly one student (`assessment_attempts.student_id`).

AssessmentAttempt to AssessmentAnswer is also one-to-many - one attempt ends up with one answer row per question that got answered, and every answer row belongs to just one attempt.

Question to AssessmentAnswer is one-to-many in the same way, except a single question shows up across many different students' attempts. Put those two together and Question/AssessmentAttempt are really many-to-many, with `assessment_answers` sitting in between as the join table.

Last one, AssessmentAttempt to AssessmentResult, is one-to-one. `finalize_attempt()` writes exactly one result row per attempt, once, and there's no result row until scoring actually happens.

See evidence/ERD_Sketch.jpeg for what I still need to draw by hand and photograph for submission.

## 5. Validation rules and constraints

| Rule | Layer | Why it matters |
|---|---|---|
| `response_value` must be between 1 and 5 (Likert scale) | frontend + backend (`AnswerSubmission.response_value`, Pydantic `Field(ge=1, le=5)`) | An out-of-range value would silently distort the weighted pathway calculation |
| `email` must be a valid email format | frontend + backend (`RegisterRequest.email: EmailStr`) | The account must be reachable for result/notification delivery (FR-013) |
| `password` must be at least 8 characters | backend (`RegisterRequest` field validator) | Baseline credential strength on a platform holding minors' data (NFR-005) |
| `attempt_id` in the path must belong to the authenticated student | backend (API/service layer today; to be enforced at the database via Row Level Security per the team's ADR-003) | Stops a student from submitting or reading another student's attempt |
| An attempt must not already be `completed` before `/submit` is accepted | backend (`finalize_attempt`, should also be a database check) | Prevents duplicate scoring and a second result row for the same attempt |
| `assessment_answers` must contain at least one row before scoring | backend (`finalize_attempt` raises `400` if no answers exist) | Prevents scoring an empty attempt into a meaningless recommendation |
| `attempt_id` and `question_id` on `assessment_answers` must reference existing rows | database (foreign key constraints) | Preserves referential integrity, an answer can't point at a deleted attempt or question |
| Exactly one `assessment_results` row per `attempt_id` | database (unique constraint on `attempt_id`) | Structurally enforces the one-to-one attempt→result relationship instead of relying on application code alone |

## 6. Synthetic sample data

Everything below is made up for this document, no real student.

**AssessmentAttempt**

| id | student_id | status | started_at | completed_at |
|---|---|---|---|---|
| a1b2c3d4-0001 | s9f8e7d6-1001 | completed | 2026-07-20T09:00:00Z | 2026-07-20T09:18:00Z |

**AssessmentAnswer** (subset, for attempt `a1b2c3d4-0001`)

| attempt_id | question_id | response_value |
|---|---|---|
| a1b2c3d4-0001 | q-001 | 4 |
| a1b2c3d4-0001 | q-002 | 2 |
| a1b2c3d4-0001 | q-003 | 5 |

**AssessmentResult**

| attempt_id | smet_score | music_creative_arts_score | movement_score | academic_excellence_score | primary_pathway | secondary_strengths | computed_at |
|---|---|---|---|---|---|---|---|
| a1b2c3d4-0001 | 78.5 | 40.0 | 55.0 | 62.0 | smet | [academic_excellence] | 2026-07-20T09:18:03Z |

(Student behind `s9f8e7d6-1001` is also made up: "Ama Boateng", `ama.boateng@example.com`.)

## 7. Query or state walkthrough

Walking through what `finalize_attempt()` actually does when the submit endpoint is hit.

It takes the `attempt_id` from the URL and the calling student's id off their Supabase JWT (through the `get_current_user_id` dependency). No request body needed here since the answers were already sent in earlier through the `/answers` calls.

First it reads: `SELECT * FROM assessment_answers WHERE attempt_id = ...` to get everything the student answered, plus a second read of the `questions` table to get each question's `pathway_weights`. If that first query comes back empty, it stops there and returns `400` - nothing gets written.

If there are answers, `scoring_service.score_assessment()` works out a weighted percentage for each pathway, takes the highest as `primary_pathway`, and anything else above a threshold becomes a `secondary_strength`.

Then it writes: an insert into `assessment_results` with the scores and pathway, then an update on `assessment_attempts` setting `status` to `completed`. Finally it responds `200` with the result as JSON, and that's what the client shows on the student's results screen.

## 8. Privacy and access control

The sensitive thing here is the raw answers (`assessment_answers.response_value`) and what gets derived from them in `assessment_results`. Tied to a student's identity, that's basically a psychological profile of a minor, not just some account field, so NFR-005 applies directly.

Who can see it: the student, but only their own attempts. A parent linked to that student can view it too but shouldn't be able to change anything (FR-008). Admins can look at it for account-management reasons, not for browsing.

Who can change it: only the student can add answers, and only to their own attempt while it's still in progress. `assessment_results` is never something a person edits - it only gets written by the scoring service. No mentor, parent, or admin should be able to touch a student's answers or results.

One more thing worth writing down here since I used AI on this assignment: real student names, emails, actual response values, any Supabase token, or the service-role key should never end up pasted into a chat with an AI tool. Only the made-up data from Section 6 is fine to share that way.

## 9. Failure scenarios

**Duplicate submission.** Say a student taps submit twice, or their app retries after the first request appears to hang. Two `POST /assessments/{attempt_id}/submit` calls land for the same attempt. Right now `finalize_attempt()` has nothing stopping this - it would just insert a second `assessment_results` row. That's a real gap, not a hypothetical one. What should happen: check `assessment_attempts.status` before scoring and return something like `409 Conflict` if it's already completed, and back that up with a unique constraint on `assessment_results.attempt_id` at the database level so the check being wrong in code isn't the only thing standing between one attempt and two result rows.

**Partial write mid-finalize.** The function does the `assessment_results` insert and the `assessment_attempts` status update as two separate calls, not one transaction. If Supabase drops the connection in between - a pool timeout, say - you could end up with a result row for an attempt that's still marked `in_progress`, or the reverse. What should happen instead: both writes go in one transaction so either both land or neither does. On failure, the student just sees something like "something went wrong scoring your assessment, try again," no stack trace, and nothing half-finished should ever be visible to them.

## 10. Test ideas

None of these exist yet - they're the gap tracked by [issue #39](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/39), which is about adding endpoint-level tests for the assessment endpoints (and parent/mentor/admin ones) that currently have none.

1. `AnswerSubmission` rejects `response_value` of 0, 6, or something non-numeric (the `Field(ge=1, le=5)` boundary).
2. `finalize_attempt()` with zero rows in `assessment_answers` returns 400 and writes nothing.
3. Calling `finalize_attempt()` twice on the same attempt doesn't produce two `assessment_results` rows.
4. A student's JWT can't be used to `GET` another student's `/assessments/{id}/result`.
5. Inserting an `assessment_answers` row with a `question_id` that doesn't exist gets rejected by the FK constraint.
6. Known answers plus known weights produce the expected score per pathway, including the tie case where two pathways come out equal.
7. Force the `assessment_results` insert to succeed and the `assessment_attempts` update to fail right after, then check the attempt isn't left in a half-done state - this one ties back to failure scenario 2.

## 11. Oral defense video link

Link: 

## 12. AI disclosure

See AI_DISCLOSURE.md for full breakdown.
