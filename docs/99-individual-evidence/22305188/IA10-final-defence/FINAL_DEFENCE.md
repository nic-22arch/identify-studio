# Final Individual System Defence

## Student details

- Name: Richmond Kweku Korsah
- Student ID: 22305188
- Team name: Cache Crew
- Project title: Identify Studio Engine
- Individual GitHub repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia10-individual-system-defence-and-contribution-evidence-richmondkorsah
- Team project repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Final release tag: [v1.2-final handoff](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/releases/tag/v1.2-release)

## 1. Contribution summary

API design and backend development. I was the team's main backend developer. I set up the FastAPI service and its Supabase Auth integration (PR #23, issue #22), then built out the REST API over the next few sprints: the versioned `/api/v1` router, a layout with endpoint modules on top, service modules under them for the logic, and Pydantic models for request and response shapes, token-based authentication as a shared dependency, and role-gated routes for all four user types (student, parent, mentor, admin).

That work covered the IDENTIFY assessment and scoring endpoints (PR #32, FR-002/003/004), the enrolment and student-dashboard endpoints (PR #40, FR-005/006/007), and role-based access control with the parent, mentor and admin endpoints (PR #41 and #42, FR-008 to FR-013). I also grew the backend test suite from 25 to 152 tests at 99% coverage (PR #43). Late in the project I added an email-confirmation gate across registration, login and every protected route to close a Critical security defect (PR #89, defect #73). At the final handoff the backend had 15 endpoint modules and 21 service modules, with 343 passing tests.

## 2. Requirement or user need

The API is the one contract every client depends on. The Expo mobile app (student and parent) and the React web dashboard (mentor and admin) have no database access of their own, so they call the FastAPI backend over HTTPS for everything.

The requirements my backend work supports:

- FR-002/003/004: take the IDENTIFY assessment, score it against the four pathways (SMET, Music and Movement, Academia, Creative Art) and return a result.
- FR-005/006/007: when a student completes an assessment, enrol them automatically and generate their pathway modules plus the three mandatory modules (Public Speaking, Emotional Intelligence, Professional Ethics).
- FR-008 to FR-013: parent visibility into a linked child, mentor session and grading workflows, and admin management of users, content and schedules.
- NFR-001 (role-based access, "no cross-role data access"): every protected route reads the caller's role from their Supabase token and refuses actions outside it.
- NFR-005 (data privacy and parental-consent capture): a parent account has to be tied to a real inbox the parent owns, or the consent record means nothing. That is what defect #73 broke and PR #89 fixed.

## 3. GitHub evidence

Repository: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew

Pull requests (all merged):

- PR #23: `feat: initialisation of FastAPI backend with the Supabase auth (#22)` (commit `249c621`)
- PR #32: `Stabilize backend CI, fix auth defects, and scaffold the IDENTIFY Assessment domain` (unscoped-logout and CORS-wildcard-with-credentials fixes; FR-002/003/004)
- PR #40: `Pathway rename + enrollment/dashboard (FR-005–007)`
- PR #41: `Role-based access control and FR-008–013 endpoints`
- PR #42: `feat: add missing backend endpoints per requirements` (parental consent on registration, `GET /assessments/current`, dashboard `PATCH` routes, admin session management)
- PR #43: `test: cover every implemented backend feature` (25 to 152 tests, 99% coverage; also filled `docs/05-testing.md` and logged 4 real defects found)
- PR #89: `fix: require email confirmation before login, block disposable emails (#73)` (commit `e11ab96`)

Issues: #22 (backend init) and #73 (Critical auth defect, closed by #89), plus #28, #29, #31, #35 and #39 for the endpoint-gap work.

Key code: `src/backend/app/api/v1/router.py`, `src/backend/app/api/v1/endpoints/` (15 modules), `src/backend/app/services/` (21 modules), `src/backend/app/dependencies.py` (`get_current_user`), and `src/backend/app/models/` (Pydantic request and response models).

Tests: `src/backend/tests/`, 343/343 passing at the `v1.2-release` tag. `tests/conftest.py` provides an in-memory fake Supabase client so CI can run without live credentials.

Docs: `docs/03-architecture.md` (API layering, the two-client Supabase model, context diagram), `docs/05-testing.md` and `docs/07-user-manual.md`.

Release: tag `v1.2-release` (Final Handoff).

## 4. System explanation

The backend is a layered FastAPI service. A request comes in at `app/main.py` and `app/api/v1/router.py` routes it to an endpoint module. The endpoint validates the body against a Pydantic model, calls a service module for the logic, and the service talks to Supabase. Authentication is a FastAPI dependency: `get_current_user` checks the bearer token with Supabase and then re-checks account state (email confirmed, mentor or admin approved) before the handler runs. There are two Supabase clients on purpose: an anon-key client for user-facing auth so row-level security applies, and a service-role client only for privileged operations.

Request-flow example, a student submitting the assessment (FR-004, then FR-005/006/007):

1. `POST /api/v1/assessments/{attempt_id}/submit` with the bearer token. The router sends it to `endpoints/assessments.py`, and `get_current_user` resolves the caller and confirms the `student` role.
2. The endpoint calls `assessment_service.finalize_attempt`, which loads the attempt's answers and passes them to `scoring_service.score_assessment`.
3. Scoring works out a percentage per pathway from each question's `pathway_weights`, picks `primary_pathway` and `secondary_strengths`, and writes one `assessment_results` row.
4. Still inside `finalize_attempt`, it creates an `enrollments` row for the attempt (one per attempt, per UC-001's postcondition, not a separate user action) and generates the `enrollment_modules` rows: the pathway-specific set plus the three mandatory modules.
5. The student's next `GET /api/v1/dashboard` call then returns those modules with their status. One POST drives scoring, enrolment and dashboard population, with no orchestration on the client.

The auth request-flow after PR #89: registration holds back the access token until `email_confirmed_at` is set, login returns `403` for an unconfirmed email, and `get_current_user` makes the same check on every protected route as a second layer. It follows the same pattern as the existing mentor and admin approval gate.

## 5. Test, review or validation evidence

- The backend test suite runs with `pytest tests/` and passes 343/343 at `v1.2-release`. I took it from 25 to 152 tests in PR #43. The fake Supabase client had only faked `client.auth`, so no endpoint that touched the database could be tested; I added an in-memory `client.table(...)` double and then covered every endpoint, role check and outage path. The count kept rising as endpoints were added: 256 at PR #85, 321 at PR #88, 343 at PR #89. Coverage was 99% after PR #43.
- Writing those tests turned up a real source bug: `finalize_attempt` never set `completed_at`, which `get_dashboard` orders by. I fixed it and pointed to the test that caught it. I recorded three smaller defects in `docs/05-testing.md` section 5 instead of changing API behaviour inside a test PR.
- `ruff check .` is clean on the backend. CI runs `make lint` and `make test`. PR #32 was where I got that job stable, replacing a placeholder smoke test with the real suite running against the fake client.
- For changes that security depends on I tested against the live Supabase project as well, because the fake client cannot exercise row-level security. For the RLS fix (PR #55) and the SHS assessment seed (PR #85) I ran scripts across all four roles and confirmed that same-owner access works, cross-tenant reads return 404 and cross-tenant writes return 403.
- All work went in by PR, following the team's version-control rules. Not every PR has a recorded approval on GitHub. PR #89 was merged without one, so what stands behind it is the 11 new tests and the traceability written into the PR body.
- After endpoint PRs I started the server with `make run` and called the new routes (health, assessment, dashboard) by hand to check they registered and returned the shapes I expected.

## 6. Limitation and future improvement

The main limitation is that the backend has no persistent job scheduler in the current deployment. Anything on a timer, such as timed-quiz expiry sweeps, upcoming-session reminders, and the FR-013 push and email notifications on assessment-scored or enrollment-created events, is handled either by client-driven auto-submit or by an admin running a sweep manually. ADR-018 records this as a known limitation instead of claiming it is automated. There is a second, narrower limitation: the email-confirmation gate in PR #89 only takes effect if the live Supabase project has its "Confirm email" Auth setting turned on, and that setting lives in the Supabase dashboard, which I could not check.

A realistic improvement is to add a proper scheduled-task mechanism, either a small worker such as APScheduler or a cron container, or Supabase scheduled Edge Functions, so that sweeps and notifications run server-side on time without a client or an admin involved. Alongside it, a CI smoke test against a staging Supabase project could fail the build if "Confirm email" is off, so that setting cannot be turned off unnoticed.

A separate limitation was on the process side rather than the code. The developers on the team never had direct contact with the client. Client communication ran entirely through the product and client manager role, no meeting between the wider team and the client was arranged, and updates reached the rest of us secondhand and often late. As a result I built the backend on assumptions. The requirements documents and the team's own reading of them were all I had, with no way to confirm anything with the client, so choices like the per-question pathway weights in the scoring service, enrolment being created automatically on submit, and the pathway-specific module lists (carried as a placeholder set under ADR-006) went in as best guesses that were never checked at the source. The channel also ran the other way without team sign-off: design points the team had not finalised were communicated to the client as settled, and internal screenshots of the beta app were shared with the client before the team had agreed to release them. Both created client expectations ahead of what we had actually committed to build. A realistic improvement is a standing communication rule: every developer gets read access to the client channel, each sprint includes a short client demo or Q&A so requirements can be verified with the client instead of relayed, and anything shared outward with the client, including screenshots and scope commitments, is agreed by the team first.

## 7. Oral-defence video

https://youtu.be/56uj0bkQWhQ?si=2Ez5jus4O98eN674

## 8. AI disclosure

AI was used, and it is logged in the team's `AI_USAGE_LOG.md`, which has several dated rows under my name between 2026/07/26 and 2026/08/27 covering PRs #32, #43, #55, #62, #85, #88 and #89. Claude Code helped me scaffold endpoint, service and model code against the requirements, build out the test suite and the fake Supabase client, track down defects (including #73 and the RLS gap), and draft documentation. For every change I ran `make lint` and `make test`, ran the live verification scripts where they applied, read each diff before staging it, wrote and checked the tests myself, and did all the commits, pushes and merges personally. When AI could not verify something, such as the Supabase "Confirm email" dashboard setting, I said so in the PR instead of treating the issue as closed. See `AI_DISCLOSURE.md` in this repository.
