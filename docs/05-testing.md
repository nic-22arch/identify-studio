# 05 - Testing and Validation Plan

## 1. Testing strategy

The backend is tested at two levels:

1. **Unit tests** for the pure decision logic that carries the business rules — pathway
   scoring (`scoring_service`), progress calculation (`dashboard_service.calculate_progress`)
   and the double-booking check (`mentor_service.find_overlap`). These take plain
   objects in and return values out, so they can assert on exact numbers and edge cases.
2. **API/integration tests** that drive every endpoint through FastAPI's `TestClient`,
   including authentication, role checks, status codes, persisted rows and the
   notifications raised as side effects.

The system depends on Supabase for both identity and data, and CI has no Supabase
project. Rather than mock each call site, `tests/conftest.py` provides one in-memory
double for the whole client:

- `FakeAuth`/`FakeAdmin` — sign-up, sign-in, token lookup, and the service-role admin
  operations (list/create/update/ban users, scoped sign-out).
- `FakeDatabase`/`FakeQuery` — a small postgrest stand-in supporting
  `select/insert/update/delete` with `eq`, `in_`, `order` and `limit`, plus the column
  defaults declared in `supabase/schema.sql`.

Both are injected with FastAPI dependency overrides, so the code under test is the real
application code path — only the network boundary is replaced. Fixtures (`student`,
`parent`, `mentor`, `admin`, `seed`) let each test arrange its own state, so no test
depends on another's leftovers.

Running the suite:

```bash
make test                                   # 152 tests
make lint                                   # ruff
python -m coverage run --source=src/backend/app -m pytest src/backend/tests/
python -m coverage report -m                # 99% statement coverage
```

## 2. Test types

| Test type | Tool/method | What it covers | Evidence location |
|-----------|-------------|----------------|------------------|
| Unit tests | pytest | Scoring rubric, progress percentage, schedule conflict detection | `src/backend/tests/test_scoring.py`, `test_dashboard.py`, `test_mentor_scheduling.py` |
| Integration tests | pytest + FastAPI `TestClient` + in-memory Supabase double | Every REST endpoint: request validation, auth, role checks, persistence, notifications | `src/backend/tests/test_assessments.py`, `test_dashboard_api.py`, `test_parent.py`, `test_mentor_api.py`, `test_admin_users.py`, `test_admin_scheduling.py`, `test_admin_content.py`, `test_notifications.py`, `test_auth.py` |
| Failure/resilience tests | pytest + monkeypatched outages | Behaviour when Supabase errors or writes nothing (503/400/401 handling) | `src/backend/tests/test_service_failures.py` |
| Security/privacy checks | pytest | Role separation, cross-account access, parent read-only access, token validation | `src/backend/tests/test_authorization.py`, `test_parent.py` |
| CI enforcement | GitHub Actions | `make setup`, `make lint`, `make test` on every push and PR | `.github/workflows/ci.yml` |
| End-to-end/manual tests | `make run` + OpenAPI docs at `/docs` | Route registration and manual walkthrough of the assessment flow | Sprint review notes |
| User acceptance tests | Client walkthrough | Pending client demo | To be recorded in `docs/05-sprint-reviews/` |

## 3. Requirements-to-test traceability

| Requirement/User story | Test case | Status | Evidence |
|------------------------|-----------|--------|----------|
| FR-001 (register/authenticate, parental consent) | `test_auth.py::test_register_success_returns_201`, `test_register_student_without_parental_consent_returns_422`, `test_login_*`, `test_logout_*` | Passing | `make test` |
| FR-002 (present assessment, record responses) | `test_assessments.py::test_get_questions_returns_seeded_questions`, `test_start_assessment_creates_in_progress_attempt`, `test_submit_answers_persists_responses` | Passing | `make test` |
| FR-003 (four pathway percentage scores) | `test_scoring.py` (all), `test_assessments.py::test_submit_assessment_scores_and_returns_primary_pathway` | Passing | `make test` |
| FR-004 (primary pathway + secondary strengths) | `test_scoring.py::test_score_assessment_reports_secondary_strengths_within_threshold`, `test_assessments.py::test_get_result_returns_persisted_scores` | Passing | `make test` |
| FR-005 (personalised enrollment) | `test_assessments.py::test_submit_assessment_enrolls_student_in_pathway_and_mandatory_modules`, `test_submit_assessment_enrolls_lessons_under_their_modules` | Passing | `make test` |
| FR-006 (mandatory modules for all students) | `test_assessments.py::test_submit_assessment_enrolls_student_in_pathway_and_mandatory_modules` | Passing | `make test` |
| FR-007 (student dashboard) | `test_dashboard_api.py::test_dashboard_returns_result_enrollment_and_progress`, `test_dashboard_uses_the_most_recently_completed_attempt`, `test_dashboard.py` (progress unit tests) | Passing | `make test` |
| FR-008 (parent linked, read-only) | `test_parent.py::test_parent_views_linked_students_dashboard`, `test_parent_cannot_view_an_unlinked_students_dashboard`, `test_parent_access_is_read_only` | Passing | `make test` |
| FR-009 (mentor schedule) | `test_mentor_api.py::test_mentor_sees_only_their_own_sessions`, `test_mentor_completes_own_session` | Passing | `make test` |
| FR-010 (mentor session notes) | `test_mentor_api.py::test_mentor_records_a_session_note`, `test_mentor_cannot_note_another_mentors_session` | Passing | `make test` |
| FR-011 (admin manages accounts) | `test_admin_users.py` (all 12) | Passing | `make test` |
| FR-012 (admin manages content/curricula/schedules) | `test_admin_content.py` (all 23), `test_admin_scheduling.py` (all 16) | Passing | `make test` |
| FR-013 (event notifications) | `test_notifications.py`, `test_assessments.py::test_submit_assessment_notifies_student`, `test_admin_scheduling.py::test_rescheduling_notifies_mentor_and_student`, `test_cancelling_notifies_mentor_and_student` | Passing for in-app delivery — see D-4 | `make test` |
| NFR-001 (role-based access control) | `test_authorization.py` (all 10), plus the per-feature 403 cases in `test_parent.py`, `test_mentor_api.py`, `test_admin_*.py` | Gap — see D-1 | `make test` |
| NFR-004 (availability/graceful degradation) | `test_service_failures.py` (all 7) | Passing | `make test` |
| NFR-005 (minor data privacy, parental consent + visibility) | `test_auth.py::test_register_student_without_parental_consent_returns_422`, `test_parent.py::test_parent_access_is_read_only` | Passing | `make test` |
| US-001 (take the assessment) | `test_assessments.py::test_current_attempt_returns_saved_answers_so_student_can_resume` plus the submit-flow tests | Passing | `make test` |
| US-002 (see scores and strengths) | `test_assessments.py::test_get_result_returns_persisted_scores` | Passing | `make test` |
| US-003 (dashboard of program and progress) | `test_dashboard_api.py::test_dashboard_returns_result_enrollment_and_progress`, `test_update_module_status_moves_progress_percentage` | Passing | `make test` |
| US-004 (parent views child's progress) | `test_parent.py` (all 9) | Passing | `make test` |
| US-005 (mentor sees schedule) | `test_mentor_api.py::test_mentor_sees_only_their_own_sessions` | Passing | `make test` |
| US-006 (mentor records notes) | `test_mentor_api.py::test_mentor_records_a_session_note` | Passing | `make test` |
| US-007 (admin manages accounts) | `test_admin_users.py::test_admin_creates_a_mentor_account`, `test_admin_updates_a_users_name_and_role`, `test_admin_deactivates_a_user` | Passing | `make test` |
| US-008 (no double-booking) | `test_admin_scheduling.py::test_double_booking_the_same_mentor_returns_409`, `test_double_booking_the_same_venue_returns_409`, `test_mentor_scheduling.py` (all 6) | Passing | `make test` |
| US-009 (notified when results ready) | `test_assessments.py::test_submit_assessment_notifies_student` | Passing for in-app; push/email not implemented (D-4) | `make test` |

## 4. Test cases

### TC-001: Student completes the IDENTIFY Assessment end to end

- Related story: US-001, US-002 (FR-002/003/004/005)
- Preconditions: registered student; question bank and module catalog seeded
- Steps: `POST /assessments` → `POST /assessments/{id}/answers` → `POST /assessments/{id}/submit`
- Expected result: 201/204/200; four pathway percentages returned; primary pathway persisted; attempt marked `completed` with `completed_at` set; student enrolled in mandatory + pathway modules and their lessons; two notifications raised
- Actual result: as expected
- Status: Passing (`test_assessments.py`)

### TC-002: Resuming a partially completed assessment

- Related story: US-001 (UC-001 alternate flow)
- Preconditions: student with an `in_progress` attempt and saved answers
- Steps: `GET /assessments/current`
- Expected result: 200 with the attempt id and previously saved answers; 404 when the student has none; another student's attempt is never returned
- Actual result: as expected
- Status: Passing (`test_assessments.py`)

### TC-003: Double-booking a mentor or venue is rejected

- Related story: US-008 (FR-012)
- Preconditions: admin account; one scheduled session at 10:00 in Room A
- Steps: `POST /admin/sessions` for an overlapping 10:30 slot with the same mentor, then with the same venue
- Expected result: 409 in both cases; non-overlapping slots and slots freed by a cancelled session succeed; a session is not treated as its own conflict when rescheduled
- Actual result: as expected
- Status: Passing (`test_admin_scheduling.py`)

### TC-004: Parent access is scoped and read-only

- Related story: US-004 (FR-008, NFR-001)
- Preconditions: parent linked to student A only; students A and B both enrolled
- Steps: `GET /parent/students`, `GET /parent/students/{A}/dashboard`, `GET /parent/students/{B}/dashboard`, `PATCH /dashboard/modules/{A's module}`
- Expected result: link list contains only A; A's dashboard returns 200; B's returns 403; the module update returns 403
- Actual result: as expected
- Status: Passing (`test_parent.py`)

### TC-005: Role separation across the API

- Related story: NFR-001
- Preconditions: one account per role
- Steps: call mentor, admin and parent routes with the wrong role, with no token, with an unknown token, and with a token whose account has no role claim
- Expected result: 403 for the wrong role, 401 for a missing/invalid token or missing role claim
- Actual result: as expected
- Status: Passing (`test_authorization.py`)

### TC-006: Dashboard reflects student progress

- Related story: US-003 (FR-007)
- Preconditions: enrolled student with four modules and two lessons
- Steps: `GET /dashboard`, `PATCH /dashboard/modules/{id}`, `PATCH /dashboard/lessons/{id}`, `GET /dashboard`
- Expected result: modules returned with nested lessons; `progress_percentage` recalculated after the update; another student's module returns 403; unknown ids return 404
- Actual result: as expected
- Status: Passing (`test_dashboard_api.py`)

### TC-007: Behaviour when Supabase is unavailable

- Related story: NFR-004
- Preconditions: auth/database calls forced to raise or to return no rows
- Steps: register, logout, list users, update user, start attempt, create parent link
- Expected result: 503 for outages and failed writes, 400 for a rejected update, 401 when token validation returns no user — never an unhandled 500
- Actual result: as expected
- Status: Passing (`test_service_failures.py`)

## 5. Known defects

| ID | Severity | Description | Requirement affected | Status |
|----|----------|-------------|----------------------|--------|
| D-1 | High | `POST /assessments/{id}/answers`, `POST /assessments/{id}/submit` and `GET /assessments/{id}/result` have no authentication dependency and no ownership check. Anyone who knows an attempt id can write answers, trigger scoring, and read another student's results. | NFR-001, FR-002 | Open |
| D-2 | Medium | `assessment_service.submit_answers` inserts rather than upserts. `assessment_answers` has primary key `(attempt_id, question_id)`, so a student who resumes and re-answers a question will hit a duplicate-key error against a real database. | US-001 (resume flow) | Open |
| D-3 | Low | `mentor_service.create_session` does not verify that `mentor_id` belongs to an account with the mentor role, so a session can be scheduled against any user id. | FR-012 | Open |
| D-4 | Low | Push and email delivery are no-op placeholders (`notification_service._send_push_placeholder`/`_send_email_placeholder`) pending provider selection (ADR-012); only the in-app `notifications` table is written. | FR-013, US-009 | Open by design |
| D-5 | Low | The mobile app (`src/mobile/`) has `jest-expo` wired into `make test`, but no actual test cases have been written yet. | — | Open |
| F-1 | Medium | `finalize_attempt` marked an attempt `completed` without setting `completed_at`, while `get_dashboard` orders completed attempts by `completed_at` to choose the latest — a student with more than one completed attempt could be shown a stale result. Found by `test_submit_assessment_marks_attempt_completed`. | FR-007 | Fixed |

Defects D-1 to D-3 should be raised as GitHub issues and fixed before the client demo.
