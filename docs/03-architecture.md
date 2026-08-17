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
| Frontend (web) | React | Client team decision; matches SRS | Out of backend scope |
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

**Identity** lives in Supabase Auth (`auth.users`), not in an app-owned table. `user_metadata` on each auth user currently carries `full_name` (set at registration). A `role` claim (student/parent/mentor/admin, per NFR-001) and parental-consent fields (FR-001, NFR-005) are **not yet captured** — this is a gap to close before Sprint 2 auth work is considered done for the real requirements (the current scaffold only does email/password registration).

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

**Notifications** (FR-013, introduced this sprint): in-app only for now — see ADR-012.

| Table | Key columns | Notes |
|-------|------------|-------|
| `notifications` | `id`, `user_id (FK)`, `event_type`, `message`, `created_at`, `read_at (nullable)` | Written by `app/services/notification_service.py::notify`, called from `finalize_attempt` (assessment scored) and `_enroll_student` (enrollment created) |

**Not yet modeled**: everything else needed for FR-001 through FR-013 is now represented in some form; remaining gaps are refinements (role/consent capture at registration, real scoring/pathway rubric, real curriculum content, push/email delivery) rather than missing domains — see the "Proposed" ADRs above for what's still provisional.

## 5. API/interface design

Mounted under `/api/v1`. Endpoints marked with a role require `app/dependencies.py::require_role`; unmarked ones only require a valid bearer token (`get_current_user_id`) or nothing.

| Method | Path | Role | Purpose |
|--------|------|------|---------|
| GET | `/health` | — | Liveness check |
| POST | `/auth/register` | — | Create a Supabase Auth user (email, password, full name, role — student/parent only) |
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
| GET | `/admin/users` | admin | List users, optional `role` filter |
| POST | `/admin/users` | admin | Create a user with any role (the mentor/admin provisioning path from ADR-007) |
| PATCH | `/admin/users/{id}` | admin | Edit a user's `full_name`/`role` |
| POST | `/admin/users/{id}/deactivate` | admin | Reversible ban (see ADR-009), not delete |
| POST | `/admin/sessions` | admin | Schedule a mentor session; 409 if mentor/venue double-booked (US-008, ADR-011) |
| POST | `/admin/questions` | admin | Author a new question |
| PATCH | `/admin/questions/{id}` | admin | Edit an existing question |
| GET/POST | `/admin/program-modules` | admin | List / create catalog entries (ADR-010) |
| PATCH/DELETE | `/admin/program-modules/{id}` | admin | Edit / remove a catalog entry |
| GET | `/notifications` | any authenticated user | The caller's own in-app notifications, newest first (FR-013, ADR-012) |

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
- Consequences: Backend correctness depends on a real Supabase project existing (still pending — see Section 2). Role-based access control (NFR-001) must be layered on top via `user_metadata`/a future `role` claim, since Supabase Auth alone doesn't model Identify Studio Engine's four roles.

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

- Status: Accepted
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
- Consequences: Deactivated accounts and their data (assessment results, enrollment, session history) are retained, not erased — appropriate given the data belongs mostly to minors (NFR-005) and accidental deactivation shouldn't mean data loss. There's no `POST /admin/users/{id}/reactivate` endpoint yet (would need `ban_duration: "0s"`) — worth adding once needed rather than speculatively now.

### ADR-010: Admin-managed program module catalog replaces the hardcoded dict

- Status: Accepted
- Context: ADR-006 shipped a hardcoded `MANDATORY_MODULES`/`PATHWAY_MODULES` dict in `assessment_service.py` as a placeholder, explicitly flagging it should be replaced once FR-012 (admin content management) existed. That's now the case.
- Decision: New `program_modules` table (`id`, `pathway` nullable, `module_name`, `module_type`), managed via `GET/POST/PATCH/DELETE /admin/program-modules` (`app/services/program_module_service.py`). `_enroll_student` (`app/services/assessment_service.py`) now queries this table (mandatory rows + rows matching the student's primary pathway) instead of the hardcoded dict. The `enrollments`/`enrollment_modules` schema and the dashboard API shape are unchanged, exactly as ADR-006 anticipated.
- Consequences: An admin must seed `program_modules` before enrollments will show any modules — if the table is empty, `_enroll_student` now creates zero `enrollment_modules` rows (rather than always guaranteeing 3 mandatory + 1 pathway module as the old hardcoded dict did). This is a real, if minor, new operational dependency worth remembering when standing up a fresh Supabase project.

### ADR-011: Fixed 60-minute session duration for double-booking checks

- Status: Proposed
- Context: US-008 requires the system to "prevent double-booking a mentor or venue for overlapping times," but `mentor_sessions` only stores a `scheduled_at` timestamp, not a duration or end time — nothing in the requirements specifies how long a session runs.
- Decision: `app/services/mentor_service.py::find_overlap` assumes a fixed `SESSION_DURATION_MINUTES = 60` for every session when checking for overlaps against the same mentor or venue; cancelled sessions are excluded from the check. Kept as a pure, no-IO function (`tests/test_mentor_scheduling.py`) so the conflict logic is fully unit-tested without Supabase.
- Consequences: If Passionate Potential runs sessions of varying length, this will under- or over-flag conflicts. Adding a `duration_minutes` column to `mentor_sessions` and threading it through `find_overlap` is a small, contained follow-up once real session-length data is known — it doesn't require a different design, just a parameter instead of a constant.

### ADR-012: In-app notifications only — push/email are placeholder hooks

- Status: Proposed
- Context: FR-013 asks for push (Expo) and email notifications on key events. No push or email provider is configured anywhere in this repo (`requirements.txt`, `.env.example`) — that's an external dependency requiring an account/API key, like the still-open Supabase project itself.
- Decision: `app/services/notification_service.py::notify` always writes a real `notifications` row (in-app, queryable via `GET /notifications`) and calls two no-op placeholder functions, `_send_push_placeholder`/`_send_email_placeholder`, so the call sites and event data are already correct once a provider is chosen — swapping the placeholders for real Expo/email calls won't require touching `finalize_attempt` or `_enroll_student`. Wired into the two events that happen synchronously within a request: assessment scored and enrollment created.
- Consequences: "Upcoming session" reminders (also listed under FR-013) are explicitly **not** implemented — they're time-based, not triggered by a request, and this backend has no scheduled-job/cron infrastructure to fire them. Real push/email delivery and session reminders are both tracked follow-ups, not silently dropped.

### ADR-013: Row Level Security enabled on every table; anon+JWT client restored everywhere

- Status: Accepted
- Context: RLS was never enabled on any table — the anon key had unrestricted read/write on every row (Supabase's default GRANTs on public-schema tables), and the only access control was the FastAPI service layer (`get_current_user`/`require_role` plus manual ownership checks in `*_service.py`). A later change papered over problems this caused by routing `assessments`, `dashboard`, `mentor`, `notifications`, `parent`, and `admin_content` endpoints through `get_supabase_admin_client` (the service-role key) instead — which bypasses RLS/GRANTs entirely and contradicts this document's own ADR-003 ("service-role is reserved for operations the anon key genuinely cannot do").
- Decision: `migrations/20260817120000_enable_rls.sql` enables RLS on every table and adds policies mirroring the ownership rules already enforced in the service layer — owning student, linked parent (`is_linked_parent()`), owning mentor, or admin (`is_admin()`, reading the `role` claim off `auth.jwt() -> 'user_metadata'`). `app/dependencies.py::get_supabase_client` now builds a fresh anon-key client per request (previously an `@lru_cache`d singleton shared across all requests — a latent session-leak bug independent of RLS) and attaches the caller's bearer token via `client.postgrest.auth(token)` so `auth.uid()`/`auth.jwt()` resolve. All six endpoint files above were reverted to `get_supabase_client`. A new `postgrest.exceptions.APIError` handler in `app/main.py` maps RLS-denied writes (Postgres code `42501`) to a 403 instead of an unhandled 500. `get_supabase_admin_client` remains for the three genuinely-privileged cases ADR-003 already named (scoped logout, admin user management, avatar bucket creation).
- Consequences: Defense-in-depth is real now — a bug in a service function's manual ownership check no longer means unrestricted data access, since the database enforces the same rule independently. Verified live against the linked Supabase project across all four roles (student/parent/mentor/admin): legitimate same-owner reads/writes succeed, cross-tenant reads return 404 (no existence leak), cross-tenant writes return 403, and public/no-auth reads (`GET /assessments/questions`, `GET /skills/{pathway}`) still work anonymously. `assessment_answers`/`assessment_results`/`enrollment_modules`/`enrollment_lessons` policies rely on same-request subqueries against tables that carry their own RLS (e.g. checking `assessment_attempts.student_id` from an `assessment_answers` policy) rather than `security definer` helper functions — this works because every helper query's filter condition is itself always visible under the referenced table's own policy for that same caller, but it means a genuinely new cross-role read pattern (e.g. an admin dashboard view) may need its RLS policy extended, not just its FastAPI route.
