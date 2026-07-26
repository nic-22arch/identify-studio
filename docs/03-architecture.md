# 03 - Architecture and Design Notes

## 1. Architecture summary

IDENTIFYHub is a client-server system. The React (web) and React Native + Expo (mobile) clients call a single FastAPI backend over HTTPS. The backend has no database of its own — it delegates identity (registration/login/logout) and persistence to Supabase (managed PostgreSQL + Supabase Auth). Two Supabase client instances are used from the backend, scoped to different privilege levels:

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
| `questions` | `id`, `text`, `pathway_weights (jsonb)` | Maps a question to a weight per pathway (SMET / Music & Creative Arts / Movement / Academic Excellence) |
| `assessment_attempts` | `id`, `student_id (FK → auth.users)`, `status`, `started_at`, `completed_at` | One row per assessment attempt |
| `assessment_answers` | `attempt_id (FK)`, `question_id (FK)`, `response_value` | One row per answered question |
| `assessment_results` | `attempt_id (FK)`, per-pathway percentage scores, `primary_pathway`, `secondary_strengths`, `computed_at` | Written once by the scoring service on submit |

`Pathway` itself is a fixed 4-value enum in code (`app/models/assessment.py`), not a database table, since the four pathways are a stable part of the IDENTIFY Studio methodology.

**Not yet modeled** (out of this sprint's scope, needed for FR-005 through FR-013): enrollments/programs, lesson/session schedules, mentor performance notes, parent↔student links, admin-managed content/curricula.

## 5. API/interface design

Mounted under `/api/v1`:

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Liveness check |
| POST | `/auth/register` | Create a Supabase Auth user (email, password, full name) |
| POST | `/auth/login` | Exchange email/password for a Supabase session |
| POST | `/auth/logout` | Bearer-token required; revokes that specific session via the service-role admin client |
| GET | `/assessments/questions` | Fetch the active question bank |
| POST | `/assessments` | Start an attempt for the authenticated student |
| POST | `/assessments/{id}/answers` | Submit answers to an in-progress attempt |
| POST | `/assessments/{id}/submit` | Finalize an attempt, run scoring, persist the result |
| GET | `/assessments/{id}/result` | Return the scored result (primary pathway + secondary strengths) |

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
- Consequences: Backend correctness depends on a real Supabase project existing (still pending — see Section 2). Role-based access control (NFR-001) must be layered on top via `user_metadata`/a future `role` claim, since Supabase Auth alone doesn't model IDENTIFYHub's four roles.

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
