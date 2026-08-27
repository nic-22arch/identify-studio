# Deployment Readiness Evidence

## Student information

Name: Richmond Kweku Korsah
Student ID: 22305188
Team name: Cache Crew
Team project: IDENTIFYHub (Identify Studio Engine), a pathway-discovery, assessment and enrollment platform for students, built for client Passionate Potential (Ms. Rachelle Annoh)
Individual repo URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia8-deployment-readiness-and-rollback-walkthrough-richmondkorsah
Team repo URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
Related team issue/PR/release:
- PR #32, `feat/sprint2-backend-foundation` (merged `add(endpoint): assessment endpoint added`, commit `9ee4250`): https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/32
- PR #41, `feat/sprint4-roles-and-endpoints` (merged `add: added the dashboard endpoints and completed FR-004 and FR-005`): https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/41
- PR #43, `test/backend-feature-test-suite` (merged `test: cover every implemented backend feature`, tagged `v0.3-staging`): https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/43
- Branch `feat/onboarding-assessment` at commit `40c9927`: enhanced 10-question flow, not yet opened as a PR (see status below)

## Selected feature / vertical slice

IDENTIFY Skills Pathway Assessment (requirements FR-002/FR-003/FR-004/FR-005/FR-006 in `docs/01-requirements.md` and `docs/03-architecture.md`).

A student answers a 10-question onboarding assessment made up of Likert-scale and multiple-choice questions. Each answer carries weights for four pathways: SMET, Music & Movement, Academia, and Creative Art. When the student submits, the backend scores every pathway as a percentage, picks a primary pathway and secondary strengths, enrolls the student in their pathway's program plus two mandatory modules (Public Speaking, Professional Ethics), and sends two in-app notifications (`assessment_scored`, `enrollment_created`).

Backend surface (`src/backend/app/api/v1/endpoints/assessments.py`):

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/assessments/questions` | Fetch the question bank |
| POST | `/api/v1/assessments` | Start a new attempt (auth required) |
| GET | `/api/v1/assessments/current` | Resume the caller's in-progress attempt |
| POST | `/api/v1/assessments/{attempt_id}/answers` | Save/replace an answer (upsert) |
| POST | `/api/v1/assessments/{attempt_id}/submit` | Score, enroll, notify |
| GET | `/api/v1/assessments/{attempt_id}/result` | Fetch a persisted result |

## Deployment context

This feature is at two different points of readiness in the same codebase, and I want to be upfront about that rather than round it up to "deployed."

The base assessment flow (Likert-only questions, start/answer/submit/result, auto-enrollment, notifications) is merged to `main` through PR #32 and PR #41, and it is live. The FastAPI backend is a single Vercel serverless function (`api/index.py` imports `app.main.app`), backed by a Supabase Postgres project, and the mobile app's web export is served from the same Vercel project (`vercel.json`). This is the code covered by the `v0.3-staging` tag.

The enhanced version, with mixed question types (Likert plus multiple-choice), the real 10-question seed content (`src/backend/scripts/seed_questions.py`), and the mobile Expo screens for taking and reviewing the assessment, was finished on branch `feat/onboarding-assessment` (commit `40c9927`, later carried onto `feat/skills-development`). Backend tests for it pass locally (`src/backend/tests/test_assessments.py`, `test_scoring.py`, `test_admin_content.py`), but it has not been opened as a PR against `main` and has not been deployed. It also needs a manual Supabase schema change (see the rollback section below) that hasn't been applied to the production project yet. The plan is to open the PR, get it through CI, apply the schema migration to production, merge, and let Vercel's git integration deploy `main` as usual.

## Environment and configuration table

| Item | Purpose | Secret? | Placeholder/example | Where configured |
|---|---|---|---|---|
| `SUPABASE_URL` | Backend's Supabase project REST endpoint | No | `https://your-project-ref.supabase.co` | Vercel project env vars (Production); `src/backend/.env` locally |
| `SUPABASE_ANON_KEY` | Anon/publishable Supabase key | No | `replace_with_anon_key` | Vercel project env vars; mobile app config |
| `SUPABASE_SERVICE_ROLE_KEY` | Full-privilege key the backend uses for all reads/writes (bypasses RLS) | Yes | `replace_with_service_role_key` | Vercel project env vars (encrypted); never committed, `src/backend/.env` is gitignored |
| `PASSWORD_RESET_REDIRECT_URL` | Deep-link scheme the backend points Supabase Auth at after password reset | No | `identifyhub://reset-password` | Default in `src/backend/app/config.py`; also has to be added to Supabase Auth's URL Configuration allow list |
| `CORS_ORIGINS` | Browser origins allowed to call the API | No | `http://localhost:8081` | Default list in `src/backend/app/config.py` |
| `EXPO_PUBLIC_API_URL` | Base URL the mobile/web client calls for the API | No | `https://identifyhub.vercel.app/api` | Mobile app config / EAS build profile |
| Vercel `projectId` / `orgId` | Links the local repo to the Vercel project for `vercel deploy` | No, but kept private | `prj_xxxxxxxxxxxxxxxxxxxx` / `team_xxxxxxxxxxxxxxxxxxxx` | `.vercel/project.json` (gitignored) |

No real secret values appear in this table or anywhere in this repository. All values above are placeholders.

## Hand-drawn deployment sketch

See `submissions/deployment-sketch.jpg` for the sketch.

## Deployment steps

Steps another student could follow to stand up and verify this feature (base flow, from `main`):

1. Clone the team repo and run `make setup` (installs `src/backend/requirements.txt` plus `ruff`, and runs `npm install` under `src/mobile`).
2. Copy `src/backend/.env.example` to `src/backend/.env` and fill in a real (test) Supabase project's `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. In the Supabase project's SQL editor, run `src/backend/supabase/schema.sql` once to create `questions`, `assessment_attempts`, `assessment_answers`, `assessment_results`, `enrollments`, `enrollment_modules`, `enrollment_lessons`, `program_modules`, `notifications`, and the rest of the tables. The schema is applied by hand; there's no migration runner in this stack yet.
4. Seed the question bank once: `cd src/backend && python -m scripts.seed_questions`. The script refuses to run twice against a non-empty `questions` table unless you pass `--force`, since it isn't idempotent.
5. Run `make lint` and `make test` locally before pushing, which mirrors what CI does.
6. Run `make run` to serve the backend locally at `http://127.0.0.1:8000` and confirm `GET /api/v1/assessments/questions` returns the 10 seeded questions.
7. For the mobile client, use `make mobile-run` to start the Expo dev server against the local backend, or `make build-web` to produce the same static export Vercel serves.
8. Push the branch and open a PR. GitHub Actions (`.github/workflows/ci.yml`, "DCIT208 Standard CI Gateway") runs `make setup && make lint && make test` on every push and on every PR into `main`.
9. On merge to `main`, Vercel's GitHub integration deploys automatically using `vercel.json` (build command `cd src/mobile && npm install && npx expo export --platform web`, with API requests under `/api/*` rewritten to the FastAPI function).
10. Before relying on the deployment, check in the Vercel dashboard that `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are set for the Production environment. Production reads these from real env vars, not from the gitignored `.env` file.
11. Deployment URL: the production Vercel deployment for the `identifyhub` project (see `.vercel/project.json`). The exact URL still needs to be confirmed by the team's DevOps/Release lead (Mohammed Kassim) and recorded in `docs/06-deployment.md`.

## Smoke-test checklist

Run against the deployed base URL (`{base}` = the Vercel deployment URL, or `http://127.0.0.1:8000` locally):

1. `GET {base}/api/v1/assessments/questions` returns 200 with a non-empty JSON array of questions (basic liveness).
2. `POST {base}/api/v1/assessments` without an `Authorization` header returns 401 (access control).
3. `POST {base}/api/v1/assessments` with a valid student auth token returns 201 with an `id`, `student_id`, and `status: "in_progress"` (valid input).
4. `POST {base}/api/v1/assessments/{attempt_id}/answers` with `response_value: 9` (outside the 1-5 Likert range) returns 422 (invalid input).
5. `POST {base}/api/v1/assessments/{attempt_id}/submit` for an attempt with zero saved answers returns 400, `"No answers submitted for this attempt."` (business-rule error).
6. `GET {base}/api/v1/assessments/{random-nonexistent-id}/result` returns 404, `"No result found for this attempt."` (not-found/system error).
7. Full happy path: start an attempt, answer all the seeded questions, submit, and check the response has a `primary_pathway` plus four scores that add up sensibly; then confirm `GET /api/v1/notifications` for that student includes an `assessment_scored` entry (end-to-end confirmation).

## Failure and rollback walkthrough

Failure selected: deploying the enhanced mixed-question-type backend (`feat/onboarding-assessment`) to production without first applying the matching Supabase schema migration.

Symptom: after the merge and deploy, Likert-only submissions keep working, but any student who reaches a multiple-choice question and submits gets a 500 Internal Server Error on `POST /api/v1/assessments/{id}/answers`. Reports come in along the lines of "the assessment freezes on one of the questions."

Likely cause: the production Supabase `assessment_answers.response_value` column still has its original `NOT NULL` constraint from the pre-migration schema (`response_value numeric not null check (...)`). The new backend code inserts `response_value: null` for multiple-choice answers, since that value now lives in the new `selected_option_id` column instead, and the database rejects the insert. CI doesn't catch this because `src/backend/tests/conftest.py` runs the whole suite against a fake in-memory database double, not the real Supabase project. A passing `make test` in CI says nothing about whether the production schema has actually been migrated.

Evidence to check: Vercel's Runtime Logs for the affected deployment show a Postgres error such as `null value in column "response_value" violates not-null constraint`, timestamped right after the merge's deploy. The Supabase Table Editor confirms `questions.question_type`, `questions.options`, and `assessment_answers.selected_option_id` are missing from the production schema, even though they're present in `src/backend/supabase/schema.sql` on `main`.

Immediate response: in the Vercel dashboard, roll back to the previous production deployment (the last one built from pre-onboarding `main`) to stop new 500s right away, and post an incident note in the team WhatsApp or a GitHub issue so the rest of the team knows multiple-choice questions are temporarily broken.

Rollback/corrective action: apply the missing migration to the production Supabase project by hand: `ALTER TABLE questions ADD COLUMN question_type text NOT NULL DEFAULT 'likert', ADD COLUMN options jsonb;` and `ALTER TABLE assessment_answers ALTER COLUMN response_value DROP NOT NULL, ADD COLUMN selected_option_id text;`. Then redeploy the same commit that was rolled back, either by re-promoting it in Vercel or by pushing an empty commit to retrigger the build.

Recovery confirmation: re-run the smoke-test checklist against production. Specifically, submit one Likert answer and one multiple-choice answer end to end and confirm both return the expected success codes (204, then 200 on submit). Watch Vercel's Runtime Logs for a clean window with no new 500s, and spot-check `assessment_answers` rows in Supabase to confirm `selected_option_id` is populated correctly for the multiple-choice answer.

## Release evidence

Tag: `v0.3-staging`, pointing at commit `594027e` ("Merge pull request #43, test: cover every implemented backend feature")
Commit (base assessment feature, deployed): `9ee4250`, "add(endpoint): assessment endpoint added", merged to `main` via PR #32
Commit (enhanced assessment, staging-ready): `40c9927`, "feat(onboarding): 10-question assessment flow (backend mixed question types, seed content, mobile screens)", on branch `feat/onboarding-assessment`, not yet merged
PR: [#32](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/32), [#41](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/41), [#43](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/43)
CI evidence: `.github/workflows/ci.yml` ("DCIT208 Standard CI Gateway") runs `make setup && make lint && make test` on every push to `main`/`feature/**`/`fix/**`/`docs/**`/`test/**` and on every PR into `main`. PR #43 specifically added test coverage for every implemented backend feature, including the assessment endpoints.
Release note: no formal GitHub Release has been cut for this feature yet. The base flow is covered under the `v0.2-sprint1`/`v0.3-staging` tags, and the enhanced flow will get its own release note once it's PR-reviewed and merged.

## Operations and handoff note

Logs: Vercel's per-deployment Runtime Logs are currently the only backend log source. There's no external log aggregator like Sentry or Datadog wired up yet. FastAPI doesn't log request bodies, so debugging a production issue means reading the raised exception's traceback in those logs and cross-checking Supabase's own Postgres/API logs.

Health checks: there's no dedicated `/health` endpoint yet. `GET /api/v1/assessments/questions` gets used informally as a liveness check since it needs a live DB connection and no auth.

Backups: the only backup mechanism is Supabase's own automatic project backups. The team doesn't run a separate export/backup job.

Support notes and known limitations:
- The pathway-scoring rubric is a placeholder (ADR-004 in `docs/03-architecture.md`). Question weights are data-driven and swappable, but the client's real "IDENTIFY Studio" scoring rules haven't been supplied yet.
- `seed_questions.py` is not idempotent. Running it twice against a non-empty `questions` table duplicates the bank and skews scoring, unless `--force` is what you actually meant to do.
- `GET /assessments/current` only returns the single most recent in-progress attempt per student, so a student can't have two attempts open at once.
- The mobile Home and Progress screens currently read a mocked "latest result" (`src/mobile/src/api/assessments.ts`), because there's no `GET /assessments/latest`-style endpoint yet. This gap is flagged directly in that file's comments and is tracked for the next sprint.

## Oral defence video link

[IA8 - Deployment Readiness Evidence](https://youtu.be/4WTHaDS2SZI)

## AI disclosure

I used AI (Claude, via Claude Code) to research this feature inside the Cache Crew team repository: reading the assessment endpoints, the service and scoring logic, the Pydantic models, the `schema.sql` diff that introduced multiple-choice support, the test suite, the CI workflow, and the git log/tag history, and to draft this document against the sections the DCIT208 IA8 brief asks for. I checked every fact cited above against the actual source in the team repo myself. File contents, commit hashes, PR numbers, tag names, test names, and HTTP status codes were all read directly from the repository, not invented, and I can explain and defend each one. I didn't let AI invent commit hashes, PR numbers, tags, endpoint behaviour, or test results, give it access to any real secrets, or have it modify any team project code. It also didn't create the hand-drawn sketch or record the oral defence video; both of those are my own work.
