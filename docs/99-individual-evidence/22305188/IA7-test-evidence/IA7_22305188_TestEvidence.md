# Test Evidence, PR Review and CI Walkthrough

## 1. Identity and repository links

- **Full name**: Richmond Kweku Korsah
- **Student ID**: 22305188
- **Team name**: Cache Crew
- **Project title**: Identify Studio Engine (formerly "IdentifyHub")
- **Individual IA7 repository**: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia7-test-evidence-pr-review-and-ci-walkthrough-richmondkorsah
- **Team project repository**: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- **Related team issue:** Issue [#29](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/29)
- **Related PR:** PR [#32](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/32)
- **Follow-up test PR**: PR [#43](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/43)

## 2. Feature context

### Selected feature

The IDENTIFY Assessment. A student answers the question bank, the backend scores their responses across the four pathways (SMET, Music and Movement, Academia, Creative Art), recommends a primary pathway plus secondary strengths, and auto-enrolls the student in the matching program modules and lessons (built by me in PR #32, tested by me in PR #43).

### User, requirement, and user story

- User: Student (12-18), the primary end user of Identify Studio Engine.
- **FR-002**: present the IDENTIFY Assessment to a student and record their responses.
- **FR-003**: calculate percentage scores for each of the four pathways.
- **FR-004**: recommend a primary pathway and surface secondary strengths.
- **FR-005/FR-006**: enroll the student in a personalized program based on the recommendation.
- **US-001**: As a student, I want to take the IDENTIFY Assessment, so that I can discover my primary talent pathway.
- **US-002**: As a student, I want to see my pathway scores and secondary strengths, so that I understand my results.

This maps to issue [#29](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/29) and implementation PR [#32](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/32).

### Acceptance criteria

- **US-001**: Given a logged-in student with no prior assessment, when they complete all assessment sections, then the system stores their responses and generates pathway scores.
- **US-002**: Given a completed assessment, when the student opens their results, then they see a percentage score for each of the four pathways and one clearly marked primary pathway.

### Why this matters to the client

Passionate Potential's entire program (digital lessons, mentor coaching, physical classes) is built around the IDENTIFY pathway a student is placed into. If scoring is wrong, or the wrong student's result can be read or overwritten, a 12-18-year-old ends up in the wrong development track, or a minor's private assessment result is exposed to someone who is not them. That touches the client's core product promise and child-safety/privacy obligations (NFR-001, NFR-005), not just a technical bug.

## 3. Test case table

Six test cases below, each grounded in real code, real tests, or the real defect register in `docs/05-testing.md` of the team repository.

| # | Test type | Starting condition | Action | Test data | Expected result | Evidence |
|---|---|---|---|---|---|---|
| 1 | Normal | Registered student, question bank seeded, no prior attempt | Student starts an attempt, answers all SMET-weighted questions, then submits | `POST /assessments` then `POST /assessments/{id}/answers` (`response_value: 3` on each seeded question) then `POST /assessments/{id}/submit` | 200 OK; `primary_pathway = "smet"`; scores array contains all four pathways with `smet: 100.0`; attempt status becomes `"completed"` | `test_assessments.py::test_submit_assessment_scores_and_returns_primary_pathway`, passing, part of the 152/152 suite run by `make test` |
| 2 | Invalid input | Registered student, one seeded question, open attempt | Student submits an answer with a response value outside the allowed 1-5 Likert range | `POST /assessments/{id}/answers` body: `answers=[{question_id: <id>, response_value: 9}]` | 422 Unprocessable Entity; no row written to `assessment_answers` | `test_assessments.py::test_submit_answers_rejects_out_of_range_response_value`, passing |
| 3 | Edge case | Two pathways receive exactly equal weighted scores from the answer set | Submit an answer set engineered so two pathways tie for the highest percentage | `test_scoring.py` fixture: equal-weight answers across two pathways | Scoring picks one pathway deterministically as `primary_pathway` (stable tie-break, not random) so the UI always shows one clearly marked primary pathway per US-002 | `test_scoring.py::test_score_assessment_handles_tie_deterministically`, passing |
| 4 | Authorization / security | Attacker (or another student) knows a valid `attempt_id` belonging to a different student, but is not authenticated as that student | Call `POST /assessments/{id}/answers`, `POST /assessments/{id}/submit`, and `GET /assessments/{id}/result` for someone else's attempt | Any `attempt_id`; no matching auth token, or a different student's token | **Expected** per NFR-001: 401/403, request rejected. **Actual**: 200/204. The endpoint has no `Depends(get_current_user_id)` at all (`assessments.py` lines 34-56), and `assessment_service` never checks the attempt's `student_id` against the caller | Logged as **D-1 (High, Open)** in `docs/05-testing.md` §5. Confirmed by reading the endpoint file directly: `start_assessment`/`get_current_attempt` both take `student_id = Depends(get_current_user_id)`, but `submit_answers`, `submit_assessment`, `get_assessment_result` do not |
| 5 | Failure / dependency | Student has an `in_progress` attempt with an answer already saved for question X | Student resumes and re-answers question X | Two `POST .../answers` calls for the same `(attempt_id, question_id)` pair | **Expected**: second answer overwrites the first (upsert). **Actual**: `submit_answers` always does a plain `insert`, and `assessment_answers` has primary key `(attempt_id, question_id)`. Against a real Postgres database this raises a duplicate-key error. CI does not catch this because the in-memory `FakeDatabase` test double does not enforce primary-key constraints | Logged as **D-2 (Medium, Open)** in `docs/05-testing.md` §5 |
| 6 | Regression | Student has two completed assessment attempts (e.g. retook the assessment) | Load the student dashboard | Two attempts seeded with different `completed_at` timestamps and different `primary_pathway` results | Dashboard must show the most recently completed attempt's result, not an older one | `test_dashboard_api.py::test_dashboard_uses_the_most_recently_completed_attempt`, passing; a regression guard for bug **F-1** (`finalize_attempt` originally did not set `completed_at`, breaking `get_dashboard`'s ordering). Found by `test_submit_assessment_marks_attempt_completed` in PR #43, fixed in the same PR |

## 4. Test data

All test data is synthetic and generated inline by the pytest fixtures (`seed`, `student`, `make_user` in `src/backend/tests/conftest.py`): fake student IDs, placeholder question text such as "I enjoy building things", and numeric response values. No real Passionate Potential student, parent, or mentor data is used anywhere in the test suite or in this document, for these reasons:

- The backend test suite never talks to the real Supabase project. `tests/conftest.py` injects an in-memory `FakeAuth`/`FakeDatabase` double via FastAPI dependency overrides (`docs/05-testing.md` §1), so there is no network path to production data during `make test`.
- The client's students are minors (12-18, NFR-005). Using any real learner's assessment answers or scores in a public GitHub repository or a submitted PDF would be a real privacy violation, not just bad practice.
- No credentials, API keys, or Supabase service-role tokens appear in any test file or in this document.

## 5. PR review walkthrough

**PR #32**: "Stabilize backend CI, fix auth defects, and scaffold the IDENTIFY Assessment domain". Merged 2026-07-27, closes #28 and #29. Self-review, since I authored it.

**Requirement fit:** Implements FR-002 to FR-006 (present assessment, score, recommend, enroll). Scoring rubric is a documented placeholder pending client input (ADR-004). Gap: no per-student ownership check on the new endpoints (D-1).

**Validation checks:** Response values are bounded (422 on out-of-range). `finalize_attempt` returns 400/404 correctly. Missing: `submit_answers` inserts instead of upserts, so it duplicate-keys against a real database on resume (D-2).

**Tests included or needed:** Shipped a fake Supabase double and basic auth/scoring tests, but no integration tests for the new assessment endpoints. Those came a sprint later in PR #43, which is where D-1 and F-1 were actually found.

**Data or privacy risk:** Assessment results are a minor's private data with no retention policy defined. Missed at review time; not logged as a defect.

**Security/authorization concern:** D-1. `submit_answers`, `submit_assessment`, and `get_assessment_result` have no ownership check, unlike `start_assessment`/`get_current_attempt` four lines above them in the same file.

**Documentation updates needed:** Traceability matrix (`docs/01-requirements.md` §8) was never updated with issue #29 after merge.

**AI disclosure check:** All use of AI was logged in `AI_USAGE_LOG.md` in the team repository.

**Review conclusion:** Would not block on the scoring placeholder or the missing retention policy. Would block on D-1: a real access-control gap on a minor's data, with the fix pattern already sitting in the same file.

## 6. CI evidence

`.github/workflows/ci.yml` ("DCIT208 Standard CI Gateway") runs on every push to `main`/`feature/**`/`fix/**`/`docs/**`/`test/**` and every PR into `main`: checkout, `make setup`, `make lint`, `make test`. Real, currently-passing pipeline, running since sprint 2.

**Commands that run**
- `make setup`: `pip install -r src/backend/requirements.txt`; `pip install ruff`; `cd src/mobile && npm install`
- `make lint`: `ruff check src/backend/`; `cd src/mobile && npx expo lint`
- `make test`: `python -m pytest src/backend/tests/` (152 tests); `cd src/mobile && npx jest --passWithNoTests`

**CI log evidence:** Merging PR #43 (added assessment endpoint coverage, found F-1) into `main` triggered a successful run.
- Run: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/actions/runs/31186909789
- Branch `main`, merge commit `594027e`, result: success, completed 2026-08-07T14:18:20Z
- Locally: `make test` 152/152 passing, 99% statement coverage (`docs/05-testing.md` §1); `make lint` clean

**What the team must still improve**
- CI is green while D-1 is open: no test can catch it because the endpoint has no ownership check to test in the first place.
- The Supabase test double does not enforce database constraints (D-2), so CI passing does not guarantee the code works against the real schema.
- Mobile has no real test cases yet (D-5); `jest --passWithNoTests` just keeps the target from breaking.

## 7. Failure or defect walkthrough

**Defect D-1 (High, Open):** missing authentication/ownership check on the assessment write and read endpoints.

- **How to reproduce:** Call `POST /api/v1/assessments/{attempt_id}/submit` or `GET /api/v1/assessments/{attempt_id}/result` with an `attempt_id` belonging to a different student. No matching token is required; the endpoint has none to check.
- **What the user would see:** No error. The request succeeds and returns another student's pathway scores and recommendation, or lets an outsider trigger scoring on someone else's in-progress attempt.
- **What evidence would appear:** In `assessments.py` (lines 34-56), `submit_answers`, `submit_assessment`, and `get_assessment_result` take only `attempt_id`, unlike `start_assessment`/`get_current_attempt` right above them, which both require `student_id: str = Depends(get_current_user_id)`. No test currently asserts a 403 here (the NFR-001 gap noted in `docs/05-testing.md` §3).
- **How the team should fix or test it:** Add the same `Depends(get_current_user_id)` check to all three routes, and in `assessment_service` raise 403 if `attempt["student_id"] != student_id`, matching the ownership pattern already used in `dashboard_service`. Add the missing tests to `test_assessments.py`, raise it as its own GitHub issue, and fix before the client demo.

## 8. Oral defence video

Link - 


## 9. AI disclosure

AI was used: Claude Code (Anthropic), to pull together this write-up from the real repo (endpoint code, test names, `docs/05-testing.md` defects, PRs #32/#43, issue #29, the CI run). All AI use is logged in `AI_USAGE_LOG.md` in the team repository.

- **What I changed**: I rewrote most of the sections manually because they were too vague sections like 2, 5, 7 and 9
- **What I verified**: Read the endpoint code myself to confirm D-1, checked the cited test names exist, confirmed PR/issue links via GitHub.
- **What's mine**: The feature choice (I built and tested it), the D-1 judgment call, and the oral defence video.
