# Test Evidence Walkthrough

## Student details
- Name: Richmond Kweku Korsah
- Student ID: 22305188
- Team name: Cache Crew
- Project title: Identify Studio Engine (formerly "IdentifyHub")
- Individual repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia7-test-evidence-pr-review-and-ci-walkthrough-richmondkorsah
- Team repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Related team issue URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/29
- Related PR URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/32 (follow-up test PR: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/43)

## Selected feature

The IDENTIFY Assessment. A student answers the question bank, the backend scores their responses across the four pathways (SMET, Music and Movement, Academia, Creative Art), recommends a primary pathway plus secondary strengths, and auto-enrolls the student in the matching program modules and lessons (built by me in PR #32, tested by me in PR #43).

## Requirement and user story

- User: Student (12-18), the primary end user of Identify Studio Engine.
- FR-002: present the IDENTIFY Assessment to a student and record their responses.
- FR-003: calculate percentage scores for each of the four pathways.
- FR-004: recommend a primary pathway and surface secondary strengths.
- FR-005/FR-006: enroll the student in a personalized program based on the recommendation.
- US-001: As a student, I want to take the IDENTIFY Assessment, so that I can discover my primary talent pathway.
- US-002: As a student, I want to see my pathway scores and secondary strengths, so that I understand my results.

Maps to issue #29 and implementation PR #32.

## Acceptance criteria

- US-001: Given a logged-in student with no prior assessment, when they complete all assessment sections, then the system stores their responses and generates pathway scores.
- US-002: Given a completed assessment, when the student opens their results, then they see a percentage score for each of the four pathways and one clearly marked primary pathway.

## Test case table

| # | Test type | Starting condition | Action | Test data | Expected result | Evidence |
|---|---|---|---|---|---|---|
| 1 | Normal | Registered student, question bank seeded, no prior attempt | Student starts an attempt, answers all SMET-weighted questions, then submits | `POST /assessments` then `POST /assessments/{id}/answers` (`response_value: 3` on each seeded question) then `POST /assessments/{id}/submit` | 200 OK; `primary_pathway = "smet"`; scores array contains all four pathways with `smet: 100.0`; attempt status becomes `"completed"` | `test_assessments.py::test_submit_assessment_scores_and_returns_primary_pathway`, passing, part of the 152/152 suite run by `make test` |
| 2 | Invalid input | Registered student, one seeded question, open attempt | Student submits an answer with a response value outside the allowed 1-5 Likert range | `POST /assessments/{id}/answers` body: `answers=[{question_id: <id>, response_value: 9}]` | 422 Unprocessable Entity; no row written to `assessment_answers` | `test_assessments.py::test_submit_answers_rejects_out_of_range_response_value`, passing |
| 3 | Edge case | Two pathways receive exactly equal weighted scores from the answer set | Submit an answer set engineered so two pathways tie for the highest percentage | `test_scoring.py` fixture: equal-weight answers across two pathways | Scoring picks one pathway deterministically as `primary_pathway` (stable tie-break, not random) so the UI always shows one clearly marked primary pathway per US-002 | `test_scoring.py::test_score_assessment_handles_tie_deterministically`, passing |
| 4 | Authorization/security | Attacker (or another student) knows a valid `attempt_id` belonging to a different student, but is not authenticated as that student | Call `POST /assessments/{id}/answers`, `POST /assessments/{id}/submit`, and `GET /assessments/{id}/result` for someone else's attempt | Any `attempt_id`; no matching auth token, or a different student's token | **Expected** per NFR-001: 401/403, request rejected. **Actual**: 200/204. The endpoint has no `Depends(get_current_user_id)` at all (`assessments.py` lines 34-56), and `assessment_service` never checks the attempt's `student_id` against the caller | Logged as **D-1 (High, Open)** in `docs/05-testing.md` §5. Confirmed by reading the endpoint file directly: `start_assessment`/`get_current_attempt` both take `student_id = Depends(get_current_user_id)`, but `submit_answers`, `submit_assessment`, `get_assessment_result` do not |
| 5 | Failure/dependency | Student has an `in_progress` attempt with an answer already saved for question X | Student resumes and re-answers question X | Two `POST .../answers` calls for the same `(attempt_id, question_id)` pair | **Expected**: second answer overwrites the first (upsert). **Actual**: `submit_answers` always does a plain `insert`, and `assessment_answers` has primary key `(attempt_id, question_id)`. Against a real Postgres database this raises a duplicate-key error. CI does not catch this because the in-memory `FakeDatabase` test double does not enforce primary-key constraints | Logged as **D-2 (Medium, Open)** in `docs/05-testing.md` §5 |
| 6 | Regression | Student has two completed assessment attempts (e.g. retook the assessment) | Load the student dashboard | Two attempts seeded with different `completed_at` timestamps and different `primary_pathway` results | Dashboard must show the most recently completed attempt's result, not an older one | `test_dashboard_api.py::test_dashboard_uses_the_most_recently_completed_attempt`, passing; a regression guard for bug **F-1** (`finalize_attempt` originally did not set `completed_at`, breaking `get_dashboard`'s ordering). Found by `test_submit_assessment_marks_attempt_completed` in PR #43, fixed in the same PR |

## Safe test data note

All test data is synthetic and generated inline by the pytest fixtures (`seed`, `student`, `make_user` in `src/backend/tests/conftest.py`): fake student IDs, placeholder question text such as "I enjoy building things", and numeric response values. No real Passionate Potential student, parent, or mentor data is used anywhere in the test suite or in this document:

- The backend test suite never talks to the real Supabase project. `tests/conftest.py` injects an in-memory `FakeAuth`/`FakeDatabase` double via FastAPI dependency overrides, so there is no network path to production data during `make test`.
- The client's students are minors (12-18, NFR-005). Using any real learner's assessment answers or scores in a public GitHub repository or a submitted PDF would be a real privacy violation, not just bad practice.
- No credentials, API keys, or Supabase service-role tokens appear in any test file or in this document.

## Failure or defect walkthrough

**Defect D-1 (High, Open):** missing authentication/ownership check on the assessment write and read endpoints.

- **How to reproduce:** Call `POST /api/v1/assessments/{attempt_id}/submit` or `GET /api/v1/assessments/{attempt_id}/result` with an `attempt_id` belonging to a different student. No matching token is required; the endpoint has none to check.
- **What the user would see:** No error. The request succeeds and returns another student's pathway scores and recommendation, or lets an outsider trigger scoring on someone else's in-progress attempt.
- **What evidence would appear:** In `assessments.py` (lines 34-56), `submit_answers`, `submit_assessment`, and `get_assessment_result` take only `attempt_id`, unlike `start_assessment`/`get_current_attempt` right above them, which both require `student_id: str = Depends(get_current_user_id)`. No test currently asserts a 403 here (the NFR-001 gap noted in `docs/05-testing.md` §3).
- **How the team should fix or test it:** Add the same `Depends(get_current_user_id)` check to all three routes, and in `assessment_service` raise 403 if `attempt["student_id"] != student_id`, matching the ownership pattern already used in `dashboard_service`. Add the missing tests to `test_assessments.py`, raise it as its own GitHub issue, and fix before the client demo.

## What I learned

Writing the tests in PR #43 is what actually found D-1 and F-1, not code review. Green CI doesn't mean no security gaps, it means the tests that exist pass. D-1 is the one to fix first: it's reproducible today on the fake test double, unlike D-2 which needs a real Postgres database to even show up.
