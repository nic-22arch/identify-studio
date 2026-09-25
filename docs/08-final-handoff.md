# 08 - Final Handoff and Post-Mortem

## 1. Final system summary

Identify Studio Engine is a client-server system (FastAPI backend, Supabase Postgres/Auth/Storage, React Native + Expo mobile app, React web dashboard) delivering the full IDENTIFY methodology described in `docs/01-requirements.md`:

- **Assessment & scoring**: students take the IDENTIFY Assessment (likert + multiple-choice questions), get scored across the four pathways (SMET, Music and Movement, Academia, Creative Art), and receive a primary-pathway recommendation plus secondary strengths. A parallel SHS Course Pathway assessment was added later using a generalized, category-agnostic scoring engine.
- **Enrollment & dashboard**: a scored assessment auto-enrolls the student in a personalized program (pathway modules + the three mandatory modules — Public Speaking, Emotional Intelligence, Professional Ethics); a student dashboard surfaces results, enrollment, and lesson/module progress.
- **Parent role**: read-only visibility into a linked child's results and progress, plus (added in the v1 school-management scope) visibility into which mentor is assigned to their child.
- **Mentor role** (mobile + a dedicated React web dashboard): manages a coaching schedule, completes sessions, records and reviews session notes, grades quiz submissions, and — as of the v1 school-management scope — authors timed quizzes and creates/grades per-student assignments with file attachments.
- **Student role additions**: takes timed or untimed quizzes with a server-issued deadline and client-driven auto-submit, and submits assignments (with file attachments) against work a mentor has assigned them.
- **Admin role** (mobile + a dedicated React web dashboard): manages user accounts (including a self-registration + approval gate for new mentor/admin accounts), the question bank (including bulk `.docx` import), the program-module catalog, session scheduling with double-booking prevention, parent/mentor link management (list/reassign/remove), session-notes visibility, assessment-result overrides, and notification broadcasts (to one user, one role, or everyone).
- **Notifications**: in-app notifications with mark-as-read/mark-all-read, plus real push (Expo) and email (SMTP) delivery for key events (assessment scored, enrollment created, upcoming session, quiz/assignment graded, admin broadcasts).

Full endpoint-by-endpoint detail is in `docs/03-architecture.md` §5 (API design) and the 18 ADRs in §7, which record every non-obvious design decision (and its rejected alternatives) made across the project.

## 2. Client acceptance evidence

<!-- TODO (team): paste in client feedback, a sign-off note, meeting-minutes excerpt,
     or an email screenshot here. Not something Claude Code can supply — this needs
     an actual record of the client accepting the delivered system. -->

## 3. Deployment links

- Live system: <!-- TODO (team): the live Vercel URL(s) for web + backend, and the mobile build/store link if applicable -->
- Demo video: <!-- TODO (team): link to the final demo recording -->
- Repository: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Final release tag: [`v1.2-release`](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/releases/tag/v1.2-release)
- Closure Week deliverable: [D10 Closure Week](10-closure-week/DCIT208_CacheCrew_D10_Closure%20Week.pdf)

## 4. Final requirements status

| Requirement | Status | Evidence |
|---|---|---|
| FR-001 — student registration/auth with parental consent | Done | Supabase Auth registration/login; parental-consent fields captured at sign-up (mobile `(auth)/sign-up.tsx`); role-gated login (`app/dependencies.py::get_current_user`) |
| FR-002 — present the IDENTIFY Assessment, record responses | Done | `POST /assessments`, `POST /assessments/{id}/answers`, `POST /assessments/{id}/submit` (`app/api/v1/endpoints/assessments.py`) |
| FR-003 — per-pathway percentage scoring | Done | `app/services/scoring_service.py` (generalized to also drive the later SHS Course Pathway assessment) |
| FR-004 — primary pathway + secondary strengths | Done | `assessment_results` table, `GET /assessments/{id}/result` |
| FR-005 — auto-enrollment in a personalized program | Done | `assessment_service.py::finalize_attempt` → `enrollments`/`enrollment_modules` |
| FR-006 — mandatory modules for every student | Done | ADR-006/ADR-010; `program_modules` catalog seeded with the three mandatory modules regardless of pathway |
| FR-007 — student dashboard (results, program, progress) | Done | `GET /dashboard`; mobile `(app)/home.tsx`/`progress.tsx` |
| FR-008 — parent read-only link + view | Done | `parent_links` table (ADR-008), `GET /parent/students`, `GET /parent/students/{id}/dashboard`; extended this session with `GET /parent/students/{id}/mentor` |
| FR-009 — mentor schedule management | Done | `GET /mentor/sessions`, `POST /mentor/sessions/{id}/complete`; admin-side double-booking check (ADR-011) |
| FR-010 — mentor session notes | Done | `POST /mentor/sessions/{id}/notes`; visibility extended to admin this session (`GET /mentor|admin/sessions/{id}/notes`) |
| FR-011 — admin user management | Done | `admin_user_service.py`; self-registration + approval gate added later (ADR-017) |
| FR-012 — admin content/curricula/schedule management | Done | `program_modules`/`questions`/session-scheduling endpoints; extended this session with admin parent/mentor link management and assessment-result override |
| FR-013 — push/email notifications | Done | ADR-012 (Expo push + SMTP email, pollable reminder job); extended this session with mark-as-read/mark-all-read and admin broadcast |

Two capabilities beyond the original FR list were added during the v1 "school management system" push (client request, not in the original baseline): **timed quizzes** (server-issued deadline, client-driven auto-submit, admin expiry sweep) and a full **assignments subsystem** (mentor-authored, per-student-targeted, file attachments, student submission, mentor grading). Full rationale and known limitations for both are in ADR-018 (`docs/03-architecture.md`).

## 5. Maintenance notes

- **No local database** — all persistence and identity go through the Supabase project referenced by `SUPABASE_URL`/`SUPABASE_ANON_KEY`/`SUPABASE_SERVICE_ROLE_KEY`. Schema changes are dual-written: a new file in `src/backend/supabase/migrations/` **and** the same SQL folded into `src/backend/supabase/schema.sql` (the consolidated reference copy) — every existing migration follows this pattern.
- **RLS is the real access-control boundary** (ADR-013) — every table has Row Level Security policies; the FastAPI service layer adds defense-in-depth checks on top, partly because the backend's test suite (`tests/conftest.py`'s fake Supabase client) doesn't simulate RLS at all, so those checks are what the automated tests actually exercise.
- **No scheduler/cron exists in this deployment** — the session-reminder job (ADR-012) and the quiz-expiry sweep (ADR-018) are both plain admin-gated endpoints meant to be invoked by an external scheduler (e.g. Vercel Cron, GitHub Actions on a schedule) that was never wired up. Wiring one up is the single highest-value follow-up for whoever maintains this next.
- **Two Supabase client privilege levels** are used deliberately (ADR-003) — an anon+JWT client for anything a normal authenticated user should be able to do under RLS, and a service-role client only for what the anon key genuinely cannot do (e.g. resolving another user's profile, private-bucket signed URLs). Don't reach for the service-role client as a shortcut past an RLS policy — fix the policy instead.
- **Storage buckets**: `avatars` is public; `assignment-files` is private (signed URLs only, ADR-018) — this distinction is deliberate (avatars are effectively public profile pictures; assignments are schoolwork belonging to minors, NFR-005) and should be preserved for any new upload feature.
- **Full architecture record**: `docs/03-architecture.md` §7 has 18 ADRs — read there before changing an existing subsystem's design, since most non-obvious decisions (and what was tried/rejected instead) are recorded there rather than only in code comments.
- **Verification loop**: `cd src/backend && pytest tests/ && ruff check .`; `cd src/web && npm run build && npm run lint`; `cd src/mobile && npx expo lint && npx tsc --noEmit`. All three are clean as of this release (338 backend tests, 0 lint/type errors on any client).

## 6. Known limitations

- **Timed-quiz auto-submit is client-driven, not server-enforced** — no scheduler exists in this deployment (see Maintenance notes), so the server's `deadline_at` prevents a client from lying about how much time it had, but can't guarantee submission happens if the app closes/crashes/loses connectivity before the deadline. The admin expiry-sweep endpoint can only mark an attempt `expired`, never invent answers the server never received.
- **No scheduler wired up in production** for either the session-reminder job (ADR-012) or the quiz-expiry sweep (ADR-018) — both are callable, idempotent endpoints, not automatic cron jobs, in this deployment.
- **Assignment/attachment uploads aren't virus-scanned**, validated only by browser-reported MIME type — same trust level as the pre-existing avatar upload.
- **No per-student due-date extensions** for assignments; one due date applies to every targeted student.
- **Assignment rubric is free text**, not a structured multi-criterion scoring engine.
- **Admin has no session-*list* browsing screen** (`GET /admin/sessions` doesn't exist) — admin can read a session's notes once its id is known some other way, but can't browse all sessions from the admin UI (ADR-016).
- **Assessment-result override doesn't recompute or touch enrollment** — it corrects the recorded score/pathway only.
- Broader gaps not filled in this pass: no automated end-to-end/integration test suite beyond the backend's fake-Supabase-client unit tests (RLS itself is only verified by manual live-Supabase scripts, per the AI_USAGE_LOG entry for the RLS fix); no load/performance testing against NFR-003's 3-second target; no formal accessibility audit against NFR-002.

## 7. Blameless post-mortem

<!-- TODO (team): this section is a team reflection exercise, not something Claude
     Code can write on your behalf — filling it in with AI-generated content would
     violate this repo's own AI_USAGE_LOG.md rule #3 (no fabricated retrospectives).
     Discuss as a team and fill in honestly. -->

### What went well?

### What went wrong?

### What surprised us?

### What would we do differently next time?

### What did each member learn?

## 8. Individual contribution summary

<!-- TODO (team): same as above — real per-member contributions, not something to
     fabricate. Each row should be something the member themselves can stand behind
     and link evidence for (PRs, issues, individual-evidence docs under
     docs/99-individual-evidence/<student-id>/). -->

| Member | Main contributions | Evidence links |
|--------|--------------------|----------------|
