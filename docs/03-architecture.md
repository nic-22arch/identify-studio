# 03 - Architecture and Design Notes

## 1. Architecture summary

> **Naming update (2026-08-10):** The project was originally named "IdentifyHub." The client later suggested "Identify Studio Hub" as an alternative; the team settled on **Identify Studio Engine** as the final product name going forward. Historical documents (sprint reviews, individual evidence, the original client brief) may still reference "IdentifyHub" and reflect the project's state at time of writing.

Identify Studio Engine is a client-server system. The React (web) and React Native + Expo (mobile) clients call a single FastAPI backend over HTTPS. The backend has no database of its own — it delegates identity (registration/login/logout) and persistence to Supabase (managed PostgreSQL + Supabase Auth). Two Supabase client instances are used from the backend, scoped to different privilege levels:

- an **anon-key client**, used for user-facing auth actions (register, login) that should run under Supabase's normal row-level-security rules
- a **service-role client**, used only for privileged operations the anon key cannot perform (currently: scoping a logout to one caller's session via the GoTrue admin API)

Expo push notifications and email (FR-013) are triggered by the backend on key events (assessment scored, enrollment created, upcoming session) but are not yet implemented (see Section 7, ADR-004 dependencies).

## 2. Technology stack

| Layer | Technology | Reason for choice | Risks/constraints |
|-------|------------|------------------|------------------|
| Frontend (web) | React (Vite + TypeScript) | Client team decision; matches SRS | Scaffolded 2026-08-25 (`src/web/`) for mentor (ADR-015) and admin (ADR-016) — parent still has no web client |
| Frontend (mobile) | React Native + Expo | Client team decision; matches SRS | Out of backend scope |
| Backend | FastAPI (Python 3.12) | Async-friendly, typed request/response models via Pydantic, fast to scaffold for a student team; corrects an earlier draft of `01-requirements.md` which listed Next.js | Team's first time building a FastAPI service in this project |
| Auth | Supabase Auth | Removes need for a custom JWT implementation; satisfies NFR-001 (role-based access) once role claims are added | No Supabase project exists yet — `.env` still uses placeholder credentials (see `01-requirements.md`/sprint-review-1) |
| Database | Supabase PostgreSQL | Same managed platform as Auth; relational model fits the fixed 4-pathway scoring domain | Schema not yet provisioned in a real project; see Section 4 |
| Hosting/deployment | Not yet decided | — | Tracked in `06-deployment.md` (still a template) |
| Testing | pytest + FastAPI `TestClient` + a fake Supabase client (`tests/conftest.py`) | Lets CI run without live Supabase credentials — see `src/backend/tests/` | Only auth + scoring are covered so far |
| Linting | ruff (`src/backend/pyproject.toml`) | Fast, single tool for lint + import order | — |

## 3. Context diagram

```mermaid
flowchart LR
    Student[Student\nReact Native/Expo] -->|HTTPS| API[FastAPI backend]
    Parent[Parent\nReact Native/Expo] -->|HTTPS| API
    Mentor[Mentor\nReact web] -->|HTTPS| API
    Admin[Administrator\nReact web] -->|HTTPS| API
    API -->|anon key| SupaAuth[Supabase Auth]
    API -->|service-role key| SupaAuth
    API -->|SQL| SupaDB[(Supabase PostgreSQL)]
    API -.->|planned: FR-013| Notify[Expo Push / Email]
```

## 4. Data model

**Identity** lives in Supabase Auth (`auth.users`), not in an app-owned table. `user_metadata` stores user-editable profile fields such as `full_name` and student parental-consent details. Authorization roles (`student`/`parent`/`mentor`/`admin`) and staff approval state are stored in trusted `app_metadata`, set through privileged backend operations. Authorization must never trust role or approval claims supplied through `user_metadata`.

**Assessment domain** (FR-002/003/004, introduced this sprint):

| Table | Key columns | Notes |
|-------|------------|-------|
| `questions` | `id`, `text`, `question_type` (`likert`/`multiple_choice`), `pathway_weights (jsonb)`, `options (jsonb)` | Likert questions carry a weight per pathway directly; multiple-choice questions carry `pathway_weights` per option instead (each option maps to one pathway) — pathways per ADR-005: SMET / Music and Movement / Academia / Creative Art |
| `assessment_attempts` | `id`, `student_id (FK → auth.users)`, `status`, `started_at`, `completed_at` | One row per assessment attempt |
| `assessment_answers` | `attempt_id (FK)`, `question_id (FK)`, `response_value`, `selected_option_id` | One row per answered question — `response_value` for likert, `selected_option_id` for multiple_choice |
| `assessment_results` | `attempt_id (FK)`, per-pathway percentage scores, `primary_pathway`, `secondary_strengths`, `computed_at` | Written once by the scoring service on submit |

`Pathway` itself is a fixed 4-value enum in code (`app/models/assessment.py`), not a database table, since the four pathways are a stable part of the IDENTIFY Studio methodology.

**Enrollment domain** (FR-005/006/007, introduced this sprint): created automatically when an attempt is finalized (`app/services/assessment_service.py::finalize_attempt`), per UC-001's postcondition — not a separate user action.

| Table | Key columns | Notes |
|-------|------------|-------|
| `enrollments` | `id`, `student_id (FK)`, `attempt_id (FK, unique)`, `primary_pathway`, `enrolled_at` | One per completed attempt |
| `enrollment_modules` | `id`, `enrollment_id (FK)`, `module_name`, `module_type (pathway\|mandatory)`, `status` | Mandatory rows (Public Speaking, Emotional Intelligence, Professional Ethics — FR-006) plus a placeholder pathway-specific set (see ADR-006) |

**Parent access** (FR-008, introduced this sprint):

| Table | Key columns | Notes |
|-------|------------|-------|
| `parent_links` | `id`, `parent_id (FK)`, `student_id (FK)`, `created_at` | Created by an admin (see ADR-008), not self-service |

**Mentor domain** (FR-009/010, introduced this sprint): sessions are created by admin scheduling (FR-012, Part 4) — mentors only read/update their own.

| Table | Key columns | Notes |
|-------|------------|-------|
| `mentor_sessions` | `id`, `mentor_id (FK)`, `student_id (FK)`, `scheduled_at`, `venue`, `status (scheduled\|completed\|cancelled)` | |
| `session_notes` | `id`, `session_id (FK)`, `mentor_id (FK)`, `note_text`, `created_at` | |

**Admin user management** (FR-011, introduced this sprint): no new tables — operates directly on Supabase Auth users via `admin_client.auth.admin` (`app/services/admin_user_service.py`), the same GoTrue admin API ADR-003 introduced for scoped logout.

**Admin content & schedule management** (FR-012, introduced this sprint): admin creates `mentor_sessions` (with a double-booking check, see ADR-011), authors the `questions` bank, and manages the `program_modules` catalog that replaced ADR-006's hardcoded dict (see ADR-010).

| Table | Key columns | Notes |
|-------|------------|-------|
| `program_modules` | `id`, `pathway (nullable)`, `module_name`, `module_type (pathway\|mandatory)` | `pathway` is null for mandatory (pathway-agnostic) modules |

**Notifications** (FR-013): in-app plus real push (Expo)/email (SMTP) delivery and a pollable upcoming-session-reminder job — see ADR-012.

| Table | Key columns | Notes |
|-------|------------|-------|
| `notifications` | `id`, `user_id (FK)`, `event_type`, `message`, `created_at`, `read_at (nullable)` | Written by `app/services/notification_service.py::notify`, called from `finalize_attempt` (assessment scored) and `_enroll_student` (enrollment created) |

**Not yet modeled**: everything else needed for FR-001 through FR-013 is now represented in some form; remaining gaps are refinements (role/consent capture at registration, real scoring/pathway rubric, real curriculum content, push/email delivery) rather than missing domains — see the "Proposed" ADRs above for what's still provisional.

## 5. API/interface design

Mounted under `/api/v1`. Endpoints marked with a role require `app/dependencies.py::require_role`; unmarked ones only require a valid bearer token (`get_current_user_id`) or nothing.

| Method | Path | Role | Purpose |
|--------|------|------|---------|
| GET | `/health` | — | Liveness check |
| POST | `/auth/register` | — | Create a Supabase Auth user (email, password, full name, role — any role; mentor/admin accounts are created pending and can't log in until an admin approves them, ADR-017) |
| POST | `/auth/login` | — | Exchange email/password for a Supabase session |
| POST | `/auth/logout` | — | Bearer-token required; revokes that specific session via the service-role admin client |
| GET | `/assessments/questions` | — | Fetch the active question bank |
| POST | `/assessments` | student | Start an attempt for the authenticated student |
| POST | `/assessments/{id}/answers` | — | Submit answers to an in-progress attempt |
| POST | `/assessments/{id}/submit` | — | Finalize an attempt, run scoring, persist the result, auto-enroll the student |
| GET | `/assessments/{id}/result` | — | Return the scored result (primary pathway + secondary strengths) |
| GET | `/dashboard` | student | Authenticated student's latest result + enrollment + progress (FR-007) |
| POST | `/admin/parent-links` | admin | Link a parent account to a student account (FR-008) |
| GET | `/parent/students` | parent | Students linked to the authenticated parent |
| GET | `/parent/students/{id}/dashboard` | parent | Read-only dashboard for a linked student only (403 if not linked) |
| GET | `/mentor/sessions` | mentor | The authenticated mentor's own sessions |
| POST | `/mentor/sessions/{id}/complete` | mentor | Mark a session complete (FR-009; 403 if not the caller's session) |
| POST | `/mentor/sessions/{id}/notes` | mentor | Record a performance note on a session (FR-010) |
| GET | `/admin/users` | admin | List users, optional `role` and `pending` filters (`pending=true` returns unapproved mentor/admin accounts, ADR-017) |
| POST | `/admin/users` | admin | Create a user with any role, pre-approved (the mentor/admin provisioning path from ADR-007) |
| PATCH | `/admin/users/{id}` | admin | Edit a user's `full_name`/`role` |
| POST | `/admin/users/{id}/approve` | admin | Approve a pending self-registered mentor/admin account (ADR-017) |
| POST | `/admin/users/{id}/deactivate` | admin | Reversible ban (see ADR-009), not delete |
| POST | `/admin/users/{id}/reactivate` | admin | Undo a deactivation (`ban_duration: "0s"`, ADR-009) |
| POST | `/admin/sessions` | admin | Schedule a mentor session; 409 if mentor/venue double-booked (US-008, ADR-011) |
| POST | `/admin/questions` | admin | Author a new question |
| POST | `/admin/questions/import` | admin | Bulk-create LIKERT questions from a `.docx` table (ADR-014); returns `{created, errors}` |
| PATCH | `/admin/questions/{id}` | admin | Edit an existing question |
| GET/POST | `/admin/program-modules` | admin | List / create catalog entries (ADR-010) |
| PATCH/DELETE | `/admin/program-modules/{id}` | admin | Edit / remove a catalog entry |
| GET | `/notifications` | any authenticated user | The caller's own in-app notifications, newest first (FR-013, ADR-012) |
| PATCH | `/notifications/{id}/read` | any authenticated user | Mark one of the caller's own notifications read (ADR-018 part 5) |
| POST | `/notifications/read-all` | any authenticated user | Mark all of the caller's notifications read (ADR-018 part 5) |
| POST | `/admin/notifications/broadcast` | admin | Notify one user, one role, or everyone; bypasses per-category preferences (ADR-018 part 5) |
| POST | `/admin/jobs/session-reminders` | admin | Meant for an external scheduler; idempotent per session (FR-013, ADR-012) |
| GET/PATCH/DELETE | `/admin/parent-links[/{id}]` | admin | List / reassign / remove a parent&ndash;student link (ADR-018 part 1) |
| GET/PATCH/DELETE | `/admin/mentor-links[/{id}]` | admin | List / reassign / remove a mentor&ndash;student link (ADR-018 part 1) |
| GET | `/mentor/sessions/{id}/notes` | mentor | Notes on the caller's own session (ADR-018 part 2) |
| GET | `/admin/sessions/{id}/notes` | admin | Notes on any session (ADR-018 part 2) |
| GET | `/admin/students/{id}/dashboard` | admin | Any student's dashboard, no ownership check (ADR-018 part 3) |
| PATCH | `/admin/assessment-results/{attempt_id}` | admin | Correct a scored result (scores / primary pathway / secondary strengths) (ADR-018 part 3) |
| GET | `/parent/students/{id}/mentor` | parent | The mentor assigned to a linked student, if any (ADR-018 part 4) |
| POST | `/quizzes/{id}/attempts` | student | Start or resume an in-progress attempt; issues `deadline_at` if timed (ADR-018 part 6) |
| PATCH | `/quizzes/attempts/{id}/submit` | student | Finalize an attempt (never rejects a late submission) (ADR-018 part 6) |
| POST | `/admin/jobs/quiz-expiry` | admin | Idempotent sweep of past-deadline `in_progress` attempts to `expired` (ADR-018 part 6) |
| POST/GET | `/mentor/assignments` | mentor | Create an assignment (with targets) / list the caller's own (ADR-018 part 7) |
| GET | `/mentor/assignments/{id}` | mentor | One of the caller's assignments, with targets + attachments |
| POST/DELETE | `/mentor/assignments/{id}/attachments[/{attachment_id}]` | mentor | Upload / remove an assignment attachment (private, signed-URL reads) |
| GET | `/mentor/assignments/{id}/submissions` | mentor | Submissions for one of the caller's assignments |
| GET | `/admin/assignments` | admin | All assignments, optional `mentor_id` filter |
| GET/POST/DELETE | `/mentor/assignment-submissions/{id}/attachments` `/grade` | mentor | List a submission's attachments; grade it (notifies the student, ADR-018 part 8) |
| GET | `/assignments/me` | student | Assignments targeted to the caller |
| GET | `/assignments/{id}` | student | One targeted assignment (403 if not targeted) (ADR-018 part 8) |
| GET | `/assignments/{id}/submission` | student | The caller's own submission for an assignment, or null |
| POST | `/assignments/{id}/submissions` | student | Create or update (pre-grade) the caller's submission |
| GET/POST/DELETE | `/assignments/submissions/{id}/attachments[/{attachment_id}]` | student | List / upload / remove the caller's own submission attachments (write blocked once graded) |

Request/response shapes are defined as Pydantic models under `app/models/` and enforced by FastAPI's automatic validation (422 on bad input, documented FR/NFR acceptance evidence relies on this).

## 6. Security and privacy considerations

- Authentication is delegated entirely to Supabase Auth — no custom password hashing or JWT signing in this codebase (NFR-001).
- Two Supabase clients are used deliberately: the anon-key client for normal user actions, and a **service-role client only for the admin-scoped logout call** (`app/dependencies.py::get_supabase_admin_client`), so the powerful service-role key is never used for anything a regular authenticated user triggers.
- CORS is restricted to an explicit origin allowlist (`Settings.cors_origins`) rather than `*`, since a wildcard origin combined with `allow_credentials=True` is both a spec violation (browsers reject it) and a CSRF-adjacent risk.
- Student data is minors' data (ages 12–18, NFR-005). Parental-consent capture and a `role`/parent-link model are required by FR-001/FR-008 but not yet implemented — flagged as a follow-up, not silently deferred.
- No pathway-scoring rubric has been supplied by the client yet; the scoring service (Section 7, ADR-004) uses a placeholder, swappable rubric so no real assessment data is misrepresented as final IDENTIFY Studio scoring.

## 7. Architecture decisions

### ADR-001: Use FastAPI, not Next.js, for the backend

- Status: Accepted
- Context: `01-requirements.md` originally listed Next.js as the backend framework, but the team scaffolded and shipped a FastAPI service in Sprint 1 (PR #22/#23) — a leftover mismatch from an earlier draft.
- Decision: FastAPI (Python) is the backend framework; the requirements doc has been corrected to match.
- Consequences: Web/mobile clients integrate with a Python/FastAPI HTTP API rather than Next.js API routes. No functional change to the client teams' integration contract (still HTTPS/JSON).

### ADR-002: Supabase Auth as the sole identity provider

- Status: Accepted
- Context: The team needs registration/login/logout without building and maintaining custom credential storage, password hashing, or JWT signing.
- Decision: All authentication goes through Supabase Auth via `supabase-py`; the backend never stores passwords or issues its own tokens.
- Consequences: Backend correctness depends on a real Supabase project existing (still pending — see Section 2). Role-based access control (NFR-001) is layered on Supabase Auth using trusted `app_metadata` claims. These claims must be assigned and changed only by privileged backend/admin operations, never by accepting user-editable `user_metadata` as authorization.

### ADR-003: Separate anon vs. service-role Supabase clients

- Status: Accepted
- Context: The original `logout_user` implementation called `sign_out()` on the same cached anon-key client used by every request, which doesn't actually scope to the calling user's session.
- Decision: Add a second, service-role-scoped client (`get_supabase_admin_client`) used only where the anon key is insufficient — currently, `admin.sign_out(access_token)` to revoke one caller's session.
- Consequences: The previously-unused `supabase_service_role_key` setting now has a real purpose. Any future admin-only endpoint (FR-011/FR-012) should reuse this client rather than adding ad hoc privilege escalation.

### ADR-004: Placeholder, configurable pathway-scoring rubric

- Status: Proposed
- Context: FR-003/FR-004 require scoring four pathways and recommending a primary + secondary strengths, but the client's actual "IDENTIFY Studio scoring rules" have not been documented anywhere in this repo.
- Decision: Ship a generic weighted-scoring implementation (`app/services/scoring_service.py`) driven by per-question, per-pathway weights stored in the `questions` table, so the scoring rule is data-driven and can be corrected once the client supplies the real rubric, without an API or schema change.
- Consequences: Current scores/recommendations are **not** validated against the client's actual methodology and must not be presented to the client as final. Getting the real rubric from Passionate Potential is a tracked dependency for Sprint 3.

### ADR-005: Pathway category names — working assumption pending client confirmation

- Status: Proposed
- Context: Three different pathway-category lists have surfaced for this project: `01-requirements.md` originally said SMET / Music & Creative Arts / Movement / Academic Excellence; a newer client-facing feature list said SMET / Music and Movement / Academia / Creative Art; the live client site's own "Programs" page lists a third, unrelated set (STEM / Art / Music / Physimatics) and doesn't use "IDENTIFY," "SMET," or any of these names at all. None of the three could be confirmed as authoritative from available sources.
- Decision: Proceed with **SMET, Music and Movement, Academia, Creative Art** (the second list) as the working assumption for the `Pathway` enum, schema, and docs, since it's the most recent client-sourced input, while flagging it as provisional rather than settled.
- Consequences: `app/models/assessment.py::Pathway`, `supabase/schema.sql`, and `01-requirements.md` all use these four names as of this ADR. If the client confirms a different set, the enum values, SQL column names (`*_score` on `assessment_results`), and every doc reference need another pass — grep for `Pathway`/`_score` to find them. Do not treat this naming as final without direct client confirmation.

### ADR-006: Placeholder enrollment module catalog

- Status: Superseded by ADR-010
- Context: FR-005 requires enrolling a student in a program (digital lessons, live coaching, physical classes) based on their pathway, and FR-006 requires every student to get Public Speaking / Emotional Intelligence / Professional Ethics regardless of pathway. The actual content catalog is owned by FR-012 (admin-managed content/curricula), which hadn't been built yet at the time.
- Decision: Auto-create an `enrollments` row plus a small hardcoded set of `enrollment_modules` (`app/services/assessment_service.py::MANDATORY_MODULES`, `PATHWAY_MODULES`) when an attempt is finalized, so FR-005/006/007 and the dashboard have something real to show now, following the same placeholder-and-swap pattern as ADR-004.
- Consequences: The module names/counts were not the client's real curriculum. This has now been replaced — see ADR-010.

### ADR-007: Role-based access control — self-registration limited to student/parent

- Status: Superseded by ADR-017
- Context: FR-008 through FR-013 (parent, mentor, admin endpoints) all need to know a caller's role, but no role field existed anywhere (flagged since ADR-002). A public registration endpoint that accepts any role would let anyone mint themselves a mentor or admin account.
- Decision: Add `Role` (`student`/`parent`/`mentor`/`admin`) to `app/models/auth.py`, stored in Supabase `user_metadata` alongside `full_name` (same mechanism, no schema change). `RegisterRequest` rejects `mentor`/`admin` (422) — public self-registration is student/parent only. Mentor and admin accounts are created by an existing admin via a protected endpoint (FR-011, Part 3). `app/dependencies.py::get_current_user`/`require_role` resolve and enforce role on every subsequent endpoint.
- Consequences: There is currently no way to create the *first* admin account through the API by design — it has to be provisioned directly (e.g. via the Supabase dashboard, or a one-off seed script) before any admin-only endpoint can be used. `docs/00-client-brief.md` additionally lists a "Manager" role not covered by this enum — out of scope until the client confirms whether it's distinct from Admin/Mentor.

### ADR-008: Parent-student links are admin-created, not self-service

- Status: Proposed
- Context: FR-008 requires a parent to be "linked" to a student, but doesn't specify the mechanism, and there's no invite-code/consent-token infrastructure anywhere in this codebase to build a self-service parent-initiated link safely.
- Decision: `parent_links` rows are created by an admin (`POST /admin/parent-links`, `require_role(Role.ADMIN)`), matching FR-011's "onboard... parents" framing rather than inventing an unspecified flow. Parents only get read access (`GET /parent/students`, `GET /parent/students/{id}/dashboard`) — there is no parent-facing write endpoint of any kind, so FR-008's "read-only" requirement holds by construction, not by convention.
- Consequences: Every parent-student relationship requires manual admin action to set up — no self-service parent onboarding yet. If the client wants parents to self-link (e.g. via an invite code shared by the school), that needs its own design pass and likely ties into FR-001's still-unimplemented parental-consent capture.

### ADR-009: Admin "deactivate" is a reversible ban, not delete

- Status: Accepted
- Context: FR-011 requires admins to be able to deactivate a user account. The Supabase GoTrue admin API (`admin_client.auth.admin`, already introduced in ADR-003) supports both `delete_user` (permanent) and `update_user_by_id(uid, {"ban_duration": ...})` (blocks login, reversible, data retained).
- Decision: `POST /admin/users/{id}/deactivate` bans the account (`ban_duration: "876000h"`, ~100 years — GoTrue has no true "indefinite" value) rather than deleting it. Banned users already fail `get_current_user`'s token validation (`app/dependencies.py`) since Supabase rejects a banned user's session at the Auth layer — no extra check needed there.
- Consequences: Deactivated accounts and their data (assessment results, enrollment, session history) are retained, not erased — appropriate given the data belongs mostly to minors (NFR-005) and accidental deactivation shouldn't mean data loss. `POST /admin/users/{id}/reactivate` (`ban_duration: "0s"`) undoes a deactivation via the same GoTrue admin API, closing the loop FR-001/FR-011 required (#35).

### ADR-010: Admin-managed program module catalog replaces the hardcoded dict

- Status: Accepted
- Context: ADR-006 shipped a hardcoded `MANDATORY_MODULES`/`PATHWAY_MODULES` dict in `assessment_service.py` as a placeholder, explicitly flagging it should be replaced once FR-012 (admin content management) existed. That's now the case.
- Decision: New `program_modules` table (`id`, `pathway` nullable, `module_name`, `module_type`), managed via `GET/POST/PATCH/DELETE /admin/program-modules` (`app/services/program_module_service.py`). `_enroll_student` (`app/services/assessment_service.py`) now queries this table (mandatory rows + rows matching the student's primary pathway) instead of the hardcoded dict. The `enrollments`/`enrollment_modules` schema and the dashboard API shape are unchanged, exactly as ADR-006 anticipated.
- Consequences: An admin must seed `program_modules` before enrollments will show any modules — if the table is empty, `_enroll_student` now creates zero `enrollment_modules` rows (rather than always guaranteeing 3 mandatory + 1 pathway module as the old hardcoded dict did). This is a real, if minor, new operational dependency worth remembering when standing up a fresh Supabase project.

### ADR-011: Per-session duration for double-booking checks

- Status: Accepted
- Context: US-008 requires the system to "prevent double-booking a mentor or venue for overlapping times." `mentor_sessions` originally only stored a `scheduled_at` timestamp, not a duration or end time, so `find_overlap` assumed a fixed 60-minute window for every session — under- or over-flagging conflicts for anything of a different length (#36).
- Decision: `mentor_sessions` gained a `duration_minutes integer not null default 60` column (`20260819100000_add_session_duration.sql`), matching the old fixed assumption for every existing row. `app/services/mentor_service.py::find_overlap` now takes a `duration_minutes` parameter for the candidate booking and reads each existing session's own `duration_minutes` for its window, instead of a shared `SESSION_DURATION_MINUTES` constant. `CreateSessionRequest`/`UpdateSessionRequest` expose `duration_minutes` (default 60) so admins can set/change it per session; cancelled sessions are still excluded from the check. Kept as a pure, no-IO function (`tests/test_mentor_scheduling.py`) so the conflict logic stays fully unit-tested without Supabase.
- Consequences: Sessions of different lengths now conflict correctly regardless of the old fixed-60-minute assumption. `SESSION_DURATION_MINUTES` remains as the model/request default, not a hardcoded assumption in the conflict check itself.

### ADR-012: Real push (Expo) and SMTP email delivery, plus a pollable session-reminder job

- Status: Accepted
- Context: FR-013 asks for push (Expo) and email notifications on key events, plus "upcoming session" reminders. No push or email provider was configured anywhere in this repo, and `app/services/notification_service.py::notify` originally only wrote the in-app `notifications` row and called two no-op placeholder functions (`#37`).
- Decision (providers): **Push** uses Expo's push API directly (`https://exp.host/--/api/v2/push/send` via `httpx`) — no account/API key needed, just each recipient's Expo push token, which any authenticated user registers via the existing `PATCH /users/me` (`UpdateProfileRequest.expo_push_token`, merged into `user_metadata` exactly like `full_name`/`phone` already are — no new table). **Email** uses SMTP (`smtplib`, stdlib) rather than a specific vendor API, so any provider works (Gmail, SendGrid's SMTP relay, Mailtrap, etc.) via `SMTP_HOST`/`SMTP_PORT`/`SMTP_USERNAME`/`SMTP_PASSWORD`/`SMTP_FROM_EMAIL` — read directly from `os.environ` rather than `app/config.py`'s `Settings`, so leaving them unset just means email is skipped rather than requiring `Settings`' unrelated required fields (`supabase_url` etc.) to also be valid wherever email is attempted. Both channels respect each recipient's `notification_preferences` (already existed on the profile, previously unused) and are best-effort — a delivery failure is swallowed, never raised, since the in-app row (what every UI actually reads today) is already written by the time either is attempted.
- Decision (call-site scope): `notify(client, user_id, event_type, message)`'s signature is unchanged, so none of its existing call sites (`assessment_service.py`, `mentor_service.py`, `quiz_service.py`) needed to change. Recipient contact info (email, push token, preferences) is looked up via the service-role client, since the caller's own anon+JWT client is frequently *not* the recipient (e.g. an admin rescheduling a session notifies the mentor and student, neither of whom is the caller) — built directly via `app.dependencies.get_supabase_admin_client()` rather than FastAPI's `Depends`, since `notify()` isn't request-scoped. Tests patch that same module-level accessor (see `tests/conftest.py`'s `client` fixture) so it resolves to the fake client without touching call sites either.
- Decision (session reminders): `mentor_sessions` gained a `reminder_sent_at timestamptz` column (`20260819110000_add_session_reminder_tracking.sql`) so a reminder is sent at most once per session. `notification_service.send_upcoming_session_reminders(admin_client, window_minutes=60)` notifies mentor + student for every `scheduled` session starting within the window and not yet reminded. This backend still has no cron of its own — the function is exposed as `POST /admin/jobs/session-reminders` (admin-role-gated, idempotent) for an external scheduler (e.g. Vercel Cron, since the API already deploys there per PR #63) to call periodically; standing that schedule up is an infra step for whoever deploys this, not something the codebase can do for itself.
- Consequences: Real delivery is only as real as the operator's configuration — an unconfigured `SMTP_HOST` or a user who never registered a push token means only the in-app row lands, which was already true before this change and is a safe default rather than a broken one. Nothing here has been verified against a real device or real SMTP account (unlike ADR-013's RLS work, which was verified live) — `tests/test_notification_delivery.py` covers the logic (token/preference gating, failure isolation, reminder idempotency) by stubbing the actual network calls, since neither a push token nor an SMTP account is available in this environment. The mobile side isn't fully wired either: `src/mobile/src/api/users.ts`'s `ProfilePatch.expo_push_token` lets a caller send a token to `PATCH /users/me`, but nothing in the app yet requests notification permission or reads a real Expo push token (that needs `expo-notifications`, an app.json config change, and device testing) — a contained follow-up, not silently dropped.

### ADR-013: Row Level Security enabled on every table; anon+JWT client restored everywhere

- Status: Accepted
- Context: RLS was never enabled on any table — the anon key had unrestricted read/write on every row (Supabase's default GRANTs on public-schema tables), and the only access control was the FastAPI service layer (`get_current_user`/`require_role` plus manual ownership checks in `*_service.py`). A later change papered over problems this caused by routing `assessments`, `dashboard`, `mentor`, `notifications`, `parent`, and `admin_content` endpoints through `get_supabase_admin_client` (the service-role key) instead — which bypasses RLS/GRANTs entirely and contradicts this document's own ADR-003 ("service-role is reserved for operations the anon key genuinely cannot do").
- Decision: `migrations/20260817120000_enable_rls.sql` enables RLS on every table and adds policies mirroring the ownership rules already enforced in the service layer — owning student, linked parent (`is_linked_parent()`), owning mentor, or admin (`is_admin()`, reading the `role` claim from `auth.jwt() -> 'app_metadata'`). Migration `20261021100000_trust_app_metadata_roles.sql` updates this database check to use trusted metadata. Before applying it to a live project, verify that every legitimate existing admin account has the correct trusted `app_metadata.role`; never promote accounts based solely on user-editable `user_metadata`. `app/dependencies.py::get_supabase_client` now builds a fresh anon-key client per request (previously an `@lru_cache`d singleton shared across all requests — a latent session-leak bug independent of RLS) and attaches the caller's bearer token via `client.postgrest.auth(token)` so `auth.uid()` and `auth.jwt()` resolve. All six endpoint files above were reverted to `get_supabase_client`. A new `postgrest.exceptions.APIError` handler in `app/main.py` maps RLS-denied writes (Postgres code `42501`) to a 403 instead of an unhandled 500. `get_supabase_admin_client` remains for the three genuinely privileged cases ADR-003 already named (scoped logout, admin user management, avatar bucket creation).
- Consequences: Defense-in-depth is real now — a bug in a service function's manual ownership check no longer means unrestricted data access, since the database enforces the same rule independently. Verified live against the linked Supabase project across all four roles (student/parent/mentor/admin): legitimate same-owner reads/writes succeed, cross-tenant reads return 404 (no existence leak), cross-tenant writes return 403, and public/no-auth reads (`GET /assessments/questions`, `GET /skills/{pathway}`) still work anonymously. `assessment_answers`/`assessment_results`/`enrollment_modules`/`enrollment_lessons` policies rely on same-request subqueries against tables that carry their own RLS (e.g. checking `assessment_attempts.student_id` from an `assessment_answers` policy) rather than `security definer` helper functions — this works because every helper query's filter condition is itself always visible under the referenced table's own policy for that same caller, but it means a genuinely new cross-role read pattern (e.g. an admin dashboard view) may need its RLS policy extended, not just its FastAPI route.

### ADR-014: .docx question bulk-import layout and parsing approach

- Status: Accepted
- Context: #38 asked for admins to upload a `.docx` of assessment questions instead of entering them one by one, but design had paused mid-session pending a decision on the file's internal layout (candidates: a Word table with one column per pathway weight, vs. structured delimited paragraphs) and on how to report per-row validation failures.
- Decision: The accepted layout is a single Word **table**: header row `Question | SMET | Music and Movement | Academia | Creative Art` (column order and case don't matter; `_` and extra whitespace are normalized), one data row per LIKERT question. This only covers LIKERT questions — `pathway_weights` maps one-to-one onto table columns, which multiple-choice's per-option weight structure doesn't; admins still add multiple-choice questions individually via the existing JSON `POST /admin/questions`. `POST /admin/questions/import` (`app/services/question_import_service.py`) parses every row, calling the already-built `assessment_service.create_question` for each valid one, and returns `{created, errors: [{row, message}]}` — invalid rows (missing question text, missing/non-numeric weight) are reported with their 1-based row number and reason, not silently dropped, and don't block the valid rows in the same file from being created.
- `.docx` is parsed via the stdlib (`zipfile` + `xml.etree.ElementTree` over `word/document.xml`'s `w:tbl`/`w:tr`/`w:tc`/`w:t` elements) instead of a third-party library like `python-docx`. Two reasons: this dev environment's Application Control policy blocks the compiled `lxml` DLL `python-docx` depends on, and PR #63 already showed a dependency that isn't importable in every environment can break the entire API on Vercel (`api/requirements.txt` drift). A `.docx` is just a zip of XML, so no dependency is needed for the subset of the format (one table, plain text cells) this feature actually reads.
- Consequences: Formatting inside a cell (bold, multiple paragraphs, etc.) is ignored — only concatenated run text is read, which is fine for a plain question-text/weight table but would need extending if richer cell content is ever required. If a future feature needs to *write* `.docx` files (not just read them), that's a different problem this ADR doesn't cover.

### ADR-015: Mentor web dashboard scaffolded as a standalone Vite app

- Status: Accepted
- Context: Section 3's context diagram has always specified mentor/admin as **React web** clients (distinct from the student/parent Expo mobile app), but no web frontend existed anywhere in the repo — issue #60 built the mentor experience as a mobile `(mentor)` route group instead, since that was the client actually being worked on at the time. Issue #77 asked for the originally-specified web client to be built for the mentor role.
- Decision: New `src/web/` app — Vite + React + TypeScript, `react-router-dom` for routing, no UI/CSS framework (plain CSS using brand tokens mirrored from `src/mobile/src/theme/tokens.ts`, so the two clients look related without a shared package). It calls the **existing** `/mentor/*` endpoints directly — no backend model, service, or endpoint changes — so there's no drift risk between the mobile and web mentor experiences beyond normal UI differences. The only backend change is adding the Vite dev server's origin to `Settings.cors_origins` (`src/backend/app/config.py`).
- Consequences: This only covers the mentor role. Admin and parent still have no web client (admin uses the mobile `(admin)` route group; parent uses `(parent)`) — building those would follow the same pattern (a new top-level route tree in `src/web/src/pages/`, reusing `src/web/src/api/client.ts` and `useAuth.tsx`) rather than a new app. A shared component/token package between `src/web/` and `src/mobile/` was deliberately not introduced yet — premature for a two-screen-set web app; revisit if/when admin or parent web views are added and duplication becomes real. (Admin followed exactly this pattern shortly after — see ADR-016.)

### ADR-016: Admin web dashboard added to the same Vite app, not a new one

- Status: Accepted
- Context: Issue #79 asked for the admin role to get the React web client the context diagram always specified, following ADR-015's mentor dashboard. The mobile `(admin)` route group stays in place — this is an additional surface, not a replacement.
- Decision: Extended `src/web/` rather than starting a second app, per ADR-015's own prediction. `useAuth.tsx` now reads the normalized role from the backend auth response, which derives the authorization role from trusted `app_metadata` (storage keys renamed from `mentor-web` to `web` accordingly — existing mentor sessions get logged out once). `Layout.tsx` picks nav items based on role. New `/admin/*` routes and pages (`src/web/src/pages/Admin*.tsx`) call the existing `/admin/*` endpoints via a new `src/web/src/api/admin.ts` — no backend changes beyond what ADR-015 already made. One real API gap surfaced: there's no `GET /admin/sessions` to list existing sessions (only `POST`/`PATCH`/`DELETE` by id), so the admin sessions page can schedule new ones but can only edit/cancel an existing one by pasting its id — flagged in the UI rather than adding an unrequested backend endpoint.
- Consequences: Parent is now the only role in the original client split without a web view (still on mobile `(parent)` only). The `AuthUser` type moved from `types/mentor.ts` to a role-neutral `types/auth.ts` since it's shared by both roles now.

### ADR-017: Mentor/admin self-registration gated by admin approval

- Status: Accepted
- Context: The web dashboard's role-select sign-in flow (ADR-015/016) made the lack of a mentor/admin sign-up path on the web client feel like a gap rather than a deliberate omission — mobile's sign-up-role screen has the same "I'm a Student"/"I'm a Parent" pattern, and there was no equivalent for staff roles. ADR-007 disallowed mentor/admin self-registration outright, because a public endpoint that accepted any role would let anyone mint themselves a mentor or admin account.
- Decision: Supersede ADR-007's restriction, not its underlying concern. `RegisterRequest` now accepts all four roles. A self-registered mentor/admin account is assigned trusted `app_metadata.approved = false` through the privileged backend operation (student/parent stay implicitly approved, matching prior behavior); `POST /auth/register` returns no usable access token for a pending account even though Supabase may have issued a session on sign-up. The gate is enforced at two points so it can't be bypassed by calling endpoints directly: `login_user` rejects a pending mentor/admin's credentials with 403 ("Your account is pending administrator approval.") instead of returning a token, and `dependencies.get_current_user` rejects the same way for *any* protected endpoint — so a token issued at sign-up before the check existed, or obtained some other way, still can't be used. Admin-created accounts (`POST /admin/users`) are unaffected — they're created with `approved: true`, since an admin explicitly vouching for the account is the approval. `GET /admin/users?pending=true` lists accounts awaiting approval; `POST /admin/users/{id}/approve` approves one. "Reject" has no new endpoint — an admin can call the existing `POST /admin/users/{id}/deactivate` (ADR-009) on a still-pending account, which is meaningful in real Supabase and leaves `approved` at `false` regardless, so the account stays blocked either way.
- Consequences: ADR-007's already-noted bootstrap problem (no way to create the *first* admin account through the API) is now sharper, not resolved — an approval loop needs at least one existing, approved admin to break it, so that first admin still has to be provisioned out-of-band (Supabase dashboard or a seed script), exactly as ADR-007 already required. Self-registration is only wired up on the web client (`src/web/`) — mobile's sign-up-role screen intentionally stays student/parent-only, since mentor/admin dashboards are web-only by design.

### ADR-018: V1 "school management" scope — admin control completion, timed quizzes, assignments

- Status: Accepted
- Context: Heading into the v1 release, the client asked for the app to behave like a real school-management system: admin has full control over everything, and mentors can see their students' data and assign timed quizzes and assignments. An investigation found admin had several concrete control gaps (couldn't edit/remove parent or mentor links once created, couldn't see session notes, couldn't correct an assessment result, notifications had no mark-as-read or broadcast path), quizzes had no time-limit concept, and assignments didn't exist in any form. This ADR covers all of it as one release-scoped body of work, decomposed into eight parts.
- Decision, by part:
  1. **Admin link management** — `GET/PATCH/DELETE` added for both `parent-links` and `mentor-links`. No RLS migration needed; both tables already had `for all using (is_admin())`. Reassignment re-points `student_id`; the parent/mentor side of a link is immutable (delete + recreate to change it).
  2. **Session notes visibility** — `GET /mentor/sessions/{id}/notes` and `GET /admin/sessions/{id}/notes` added; existing RLS already allowed both. No admin session-*browsing* UI was built alongside this — admin still has no `GET /admin/sessions` list (a gap ADR-016 already flagged) — so this is only reachable once a session id is known some other way.
  3. **Assessment result override** — `assessment_results` gained an admin `UPDATE` RLS policy (no prior one existed) and `PATCH /admin/assessment-results/{attempt_id}` (partial update: scores, primary pathway, secondary strengths). Deliberately does not recompute or touch `enrollment_modules` — an override corrects the recorded result, it doesn't replay enrollment logic.
  4. **Parent sees assigned mentor** — `GET /parent/students/{id}/mentor`. `mentor_links` RLS doesn't let a parent read it directly, so the service resolves it via the service-role client (same pattern `notification_service._get_recipient_profile` already uses), after the existing parent-link ownership check.
  5. **Notifications: mark-as-read + admin broadcast** — `notifications` gained an `UPDATE` RLS policy (`user_id = auth.uid()`). `PATCH /notifications/{id}/read`, `POST /notifications/read-all`, and admin `POST /admin/notifications/broadcast` (to one user, one role, or everyone — validated as mutually exclusive). Broadcasts are deliberately **not** gated by per-category notification preferences, so an admin announcement always reaches its targets.
  6. **Timed quizzes** — `quizzes.time_limit_minutes`, `quiz_submissions.started_at`/`deadline_at`, and two new statuses (`in_progress`, `expired`). One unified attempt lifecycle for timed and untimed quizzes (`deadline_at` is simply null when untimed): `POST /quizzes/{id}/attempts` starts or resumes an in-progress attempt without restarting its clock; `PATCH /quizzes/attempts/{id}/submit` finalizes it and never rejects a late submission (an unswept `in_progress` row is honored, matching "auto-submit whatever's answered"); `POST /admin/jobs/quiz-expiry` sweeps abandoned attempts past their deadline to `expired`, mirroring ADR-012's reminder-job shape exactly. See the client-driven-enforcement caveat below.
  7. **Assignments (mentor authoring)** — new subsystem, not an extension of `Quiz` (a per-student-targeted, mentor-authored sibling to quizzes' curriculum-wide, admin-authored shape). Five tables: `assignments` × `assignment_targets` (join table, mirrors the quizzes/quiz_submissions content-vs-instance split), `assignment_attachments`, `assignment_submissions` (one current submission per student per assignment — no attempt history; resubmission before grading is an upsert), `assignment_submission_attachments`. Storage bucket `assignment-files` is **private** (unlike the public `avatars` bucket) since this is schoolwork belonging to minors (NFR-005) — every read goes through a short-lived `create_signed_url`, never a permanent public URL. Rubric is free text, not a structured multi-criterion scoring engine — grading is one score + feedback, matching quiz grading's shape.
  8. **Assignments (student submission + grading)** — `GET /assignments/me`, `GET /assignments/{id}`, `GET /assignments/{id}/submission`, `POST /assignments/{id}/submissions` (student), attachment upload/list/delete under `/assignments/submissions/{id}/attachments` (student, write allowed only while `status = 'submitted'` — a graded submission is read-only but still listable), and `POST /mentor/assignment-submissions/{id}/grade` (mentor; notifies the student via a new `assignment_graded` event). `assignment_submissions` RLS also lets a linked parent read a graded submission (extends the existing `is_linked_parent()` precedent), though no parent-facing endpoint was built for it in v1 — it's an RLS-level allowance for a future parent view, not yet reachable through the API.
- Consequences (known limitations, stated plainly rather than overclaimed):
  1. **Timed-quiz auto-submit is client-driven, not server-enforced.** No scheduler exists anywhere in this deployment (confirmed by code search — ADR-012's own reminder job is a manually-invoked endpoint, not a cron). The server-issued `deadline_at` stops a client from lying about how much time it had; it does not guarantee submission happens if the app is closed, crashes, or loses connectivity before the deadline. The expiry sweep (`POST /admin/jobs/quiz-expiry`) can only mark an attempt `expired` — it can never invent answers the server was never sent.
  2. **The expiry sweep isn't wired to any external scheduler** — same unresolved gap ADR-012 already has for the session-reminder job. It's a callable, idempotent endpoint, not an automatic cron in this deployment.
  3. Assignment attachments and quiz answers aren't virus-scanned or validated beyond browser-reported MIME type — same trust level the existing avatar upload already has.
  4. No per-student due-date extensions for assignments in v1 — one due date applies to every targeted student.
  5. The server does not independently re-verify that an assignment target is actually one of the mentor's linked students at write time (the client only ever offers the mentor's own linked students as candidates) — parity with how session creation already trusts its caller for the mentor/student pair, not a new gap unique to this feature.
  6. Admin session-notes `GET` (part 2) still has no browsing UI, since admin has no session-*list* screen at all (`GET /admin/sessions` doesn't exist — ADR-016).
