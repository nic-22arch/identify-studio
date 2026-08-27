# Security, Privacy and Maintainability Review

## Student details

- Name: Richmond Kweku Korsah
- Student ID: 22305188
- Team name: Cache Crew
- Team project title: IDENTIFYHub
- Individual repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia9-security-privacy-and-maintainability-review-richmondkorsah
- Team repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Related team issue/PR URL:
  - Issue #37: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/37
  - PR #69 (merged the implementation): https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/69

## Selected feature

**Notification sending** (FR-013). The backend sends an in-app notification,
a push notification through Expo, and an email through SMTP whenever a key
event happens: an assessment is scored, a student is enrolled, a quiz is
graded, or a mentoring session is rescheduled, cancelled, or coming up. I
personally implemented the real push/email delivery and the
session-reminder job in `src/backend/app/services/notification_service.py`,
`src/backend/app/api/v1/endpoints/notifications.py`, and the related admin
job endpoint (commit `19e2c8e`, PR #69, closing issue #37; see
`docs/03-architecture.md` ADR-012). Before this work, `notify()` only wrote
the in-app row and called two no-op placeholder functions.

Client: Ms. Rachelle Annoh, Passionate Potential. The intended users are
teachers (mentors/admins) and students aged 12 to 18, so several of the
recipients of these notifications are minors.

## Linked requirement and user story

**Requirement (FR-013):** "The system shall send notifications (push via Expo
and email) for key events such as assessment completion, enrollment, and
upcoming sessions." (`docs/01-requirements.md`, Executive Summary, Medium
priority.)

**User story (US-009):** "As a student, I want to receive a notification when
my assessment results are ready, so that I don't have to keep checking
manually." (`docs/01-requirements.md`, linked to UC-001.)

**Acceptance criteria** (from `docs/01-requirements.md` §7, US-009, plus the
issue #37 criteria I implemented against):

1. Given a student whose assessment has just been scored, when scoring
   completes, then a push and/or email notification is sent within a defined
   time window (e.g., 1 minute); verified by
   `tests/test_notification_delivery.py::test_email_sent_when_smtp_is_configured`.
2. Given `notify()` originally only had placeholder push/email hooks, when a
   provider is chosen (Expo push + SMTP email), then the placeholders are
   replaced with real calls with no change needed at the `notify()` call
   sites in `assessment_service.py` / `mentor_service.py` / `quiz_service.py`.
3. Given FR-013 also requires "upcoming session" reminders, when this is
   built, then a pollable job exists (`POST /admin/jobs/session-reminders`)
   that notifies the mentor and student once per session, never twice;
   verified by `test_session_reminder_job_notifies_mentor_and_student_once`.

## Data inventory

| Data item | Purpose | Sensitivity | Storage/location | Who can access it? | Synthetic or real? |
|---|---|---|---|---|---|
| `notifications.user_id` | Identifies the recipient of an event | Personal identifier | `notifications` table, managed Supabase Postgres project | Recipient only (own row, via RLS); admin can insert on others' behalf but cannot read others' rows through the app | Synthetic (dev/test data) |
| `notifications.event_type` / `message` | Describes what happened (e.g., "Your IDENTIFY Assessment has been scored. Primary pathway: SMET.") | Medium; can reveal a minor's assessment outcome or session details | `notifications` table | Recipient only | Synthetic |
| `notifications.created_at` / `read_at` | Ordering and (future) read-state tracking | Low | `notifications` table | Recipient only | Synthetic |
| Recipient email | SMTP delivery target | Personal data (medium) | Supabase Auth `auth.users` (accessed via `user_metadata`/`response.user.email`) | Read only by `notify()` via the service-role admin client; not exposed through any student/parent/mentor-facing endpoint | Synthetic |
| `expo_push_token` | Push delivery target | Device identifier (medium) | Supabase Auth `user_metadata`, set via `PATCH /api/v1/users/me` | Owner (write), `notify()` (read via service-role client) | Synthetic |
| `notification_preferences` (`assessment_results`, `session_reminders`, `program_updates`) | Per-user opt-out flags | Low | Supabase Auth `user_metadata` | Owner (write), `notify()` (read) | Synthetic |

Notification content leaves the app's own access-controlled system twice:
once to Expo's public push endpoint (`https://exp.host/--/api/v2/push/send`,
no API key) and once over SMTP to a third-party mail provider. Both are
best-effort side effects of `notify()` in
`src/backend/app/services/notification_service.py`.

## Access-control matrix

| Role | Create | View | Update | Delete | Export/Approve/Manage |
|---|---|---|---|---|---|
| Guest (no token) | No | No (401; `test_notifications_require_authentication`) | No | No | No |
| Student | No direct create endpoint. Notifications are created as a side effect of the student's own actions (e.g., finishing an assessment) via `notify(client, student_id, ...)` on the student's own authenticated client | Own notifications only, via `GET /api/v1/notifications` (server-side filter on `get_current_user_id`, backed by RLS `user_id = auth.uid()`) | No update endpoint exists (`read_at` is never set) | No | No |
| Parent | No | Own notifications only (same endpoint). Note: no `notify()` call in the current codebase targets a parent's `user_id`, so parents do not currently receive assessment/enrollment notifications about their linked student | No | No | No |
| Mentor | No direct create endpoint. Receives notifications as a side effect of admin actions (`session_rescheduled`, `session_cancelled`) | Own notifications only | No | No | No |
| Admin | Can trigger `notify()` on behalf of another user only from admin-only endpoints (`PATCH/DELETE /admin/sessions/{id}`, both gated by `require_role(Role.ADMIN)`); the DB `notifications_insert` RLS policy permits this via `user_id = auth.uid() or is_admin()` | Own notifications only. No admin endpoint exists to view another user's notification history | No | No | Runs `POST /admin/jobs/session-reminders` (`require_role(Role.ADMIN)`, confirmed 403 for non-admin by `test_non_admin_cannot_run_the_session_reminder_job`) |

**Access-control rule (plain statement):** Any authenticated user may list
only their own notifications; the query is scoped server-side by the caller's
own `user_id`, not a client-supplied parameter, and is additionally enforced
by Postgres RLS on the `notifications` table
(`src/backend/supabase/migrations/20260817120000_enable_rls.sql`:
`notifications_select` requires `user_id = auth.uid()`, `notifications_insert`
requires `user_id = auth.uid() or is_admin()`). No role, including admin,
can currently list another user's notifications through the API; only admins
can trigger the delivery of a notification to someone else, and only from the
two admin-only session endpoints.

## Abuse case or privacy risk

### Risk

A minor's notification content (assessment-scored, session details) is
delivered to whatever contact channel is currently on the account:
`expo_push_token` and email, read via the service-role Supabase client
inside `_get_recipient_profile()` in `notification_service.py`, which
deliberately bypasses RLS ("Needs the service-role client regardless of who's
calling `notify()`"). `expo_push_token` can be overwritten by the account
owner at any time via `PATCH /api/v1/users/me`, and account passwords only
need to be 8 characters (`ChangePasswordRequest.password_min_length` in
`app/models/user.py`).

### How it could happen

If a student's account session or password is compromised (for example, a
shared school device, a weak or reused 8-character password, or a device
left signed in), an attacker who gains access can register their own
`expo_push_token` on that account. From that point on, every future FR-013
event for that student, including "Your IDENTIFY Assessment has been scored,
primary pathway: X", is silently pushed to the attacker's device instead of,
or in addition to, the real student, with no notice to the student that the
recipient channel changed.

### Harm

Exposure of a minor's assessment outcome and session schedule/location to
someone who is not the account holder is a real privacy harm given the
client's own NFR-005 ("Student data (minors) shall be stored and handled in
compliance with applicable data protection expectations"), and given that
parental-consent capture is explicitly flagged as not yet implemented in
`docs/03-architecture.md` §6. It also compounds a deployment-level gap the
team has already self-documented in `docs/06-deployment.md`
§"Environments": PR preview builds currently point at the same production
Supabase project unless preview-specific env vars are set, so an untested
preview branch touching this code path could trigger real `notify()` calls,
meaning real push/email sends to real accounts, during review.

### Mitigation

1. Require re-authentication (or an email confirmation step) before a device
   token change or password change takes effect, so a compromised session
   alone cannot silently redirect future notifications.
2. Add an audit trail (or at minimum a log line) whenever `expo_push_token`
   or `email` changes on an account, so a hijack is detectable after the
   fact.
3. Keep notification `message` text generic, as it is today (it does not yet
   include raw scores), until parental-consent and a verified-channel model
   (FR-001/FR-008) are implemented. Do not enrich message content with more
   sensitive detail before that.
4. Point PR preview deployments at a separate, non-production Supabase
   project (already identified as a gap in `docs/06-deployment.md`) so a
   preview build can never trigger a real `notify()` send to a real user.

## Failure walkthrough

### Scenario

Notification delivery (push and/or email) fails or is unconfigured while the
triggering action completes, for example `SMTP_HOST` is unset, or the Expo
push API is unreachable. This is directly covered by `_send_push`/`_send_email`
in `notification_service.py`, both of which wrap the external call in
`try/except Exception: pass`, and by
`tests/test_notification_delivery.py::test_push_delivery_failure_does_not_break_the_request`
and `test_email_skipped_when_smtp_is_not_configured`.

### What the user sees

Nothing different. The triggering request (for example, an admin cancelling
a session, or a student's assessment being finalized) still returns its
normal success response (`204`/`200`). The failure is invisible at the API
boundary by design, per the code comment: "a delivery failure must never
break the caller's request."

### What data is preserved

The in-app `notifications` row is always written first, before push/email
is attempted, so the event is never lost. The student/mentor will still see
it via `GET /api/v1/notifications` even if push and email both fail. The
underlying business action (session cancel, assessment scoring, enrollment)
is not rolled back by a delivery failure.

### What is logged

Currently nothing. `except Exception: pass` in both `_send_push` and
`_send_email` silently discards the exception with no log line, no metric,
and no record of which delivery failed or why. I checked both functions
directly; there is no `logging` call anywhere in `notification_service.py`.

### How the team recovers

Today, recovery is manual and after-the-fact: a user reports "I never got a
notification," and there is no server-side evidence to diagnose whether it
was a missing token, an SMTP outage, or a disabled preference. A fix I would
propose, not yet built, is to log a structured warning (`user_id`,
`event_type`, exception type) in both `except` blocks so failures are at
least visible in Vercel's function logs, and to track delivery outcome
(`sent`/`skipped`/`failed`) as a column on the `notifications` row so
support/admin can see it without redeploying code.

## Verification plan

1. Access-control test (existing): `test_user_does_not_see_another_users_notifications`
   confirms one student cannot see another student's notifications through
   `GET /api/v1/notifications`.
2. Authentication test (existing): `test_notifications_require_authentication`
   confirms the endpoint returns 401 with no bearer token.
3. Admin-boundary test (existing): `test_non_admin_cannot_run_the_session_reminder_job`
   confirms a mentor cannot trigger `POST /admin/jobs/session-reminders` (403).
4. Preference-respect test (existing): `test_push_respects_notification_preferences`
   confirms a student who has turned off `session_reminders` does not receive
   a push for a session event.
5. Delivery-failure resilience test (existing): `test_push_delivery_failure_does_not_break_the_request`
   confirms the triggering request still succeeds and the in-app row is still
   written when push delivery raises.
6. RLS review question (manual, to run against the actual Supabase project,
   not just the mocked test client): query the `notifications` table
   directly as an authenticated non-admin user via the REST API/SQL editor
   and confirm Postgres itself, not just the FastAPI layer, refuses rows
   belonging to another `user_id`.
7. New check to add (not yet covered): a test asserting that a failed
   `_send_push`/`_send_email` call produces a log record, once structured
   logging (proposed above) is added. There is currently no test for this
   because there is currently no logging to test.
8. New check to add (not yet covered): confirm, by inspecting Vercel's
   Preview environment variable scoping for this project, whether preview
   deployments are still pointed at the production Supabase project, per the
   gap noted in `docs/06-deployment.md`.

## Maintenance and handoff note

### Configuration

Email delivery is gated entirely by whether `SMTP_HOST` is set
(`src/backend/.env.example` lists `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`,
`SMTP_PASSWORD`, `SMTP_FROM_EMAIL`). If unset, email is silently treated as
disabled, not an error. Expo push needs no API key for basic sends. The
reminder job (`POST /admin/jobs/session-reminders`) has no scheduler of its
own in this repo and must be invoked periodically by an external scheduler,
such as Vercel Cron; see ADR-012.

### Known limitations

These are real and current, not hypothetical.

1. Delivery failures are silently swallowed with no logging (see Failure
   walkthrough).
2. `read_at` exists on the `Notification` model/schema but no endpoint
   currently sets it; "mark as read" is not implemented.
3. No admin endpoint exists to view another user's notification history
   for support/debugging purposes.
4. Parents never receive FR-013 notifications about their linked student
   today. `notify()` is never called with a parent's `user_id` anywhere in
   the codebase, even though FR-008 gives parents a read-only dashboard.
5. Parental-consent capture (FR-001/NFR-005) is explicitly not yet
   implemented, which matters here because this feature sends a minor's
   activity data outside the app to push/email channels.

### Technical debt

`_get_recipient_profile()` always uses the service-role admin client, which
was originally documented in `app/dependencies.py` as reserved for
"admin-scoped logout" only. Widening that key's usage into every `notify()`
call increases the blast radius if that function or key is ever misused.
This is worth revisiting so the service-role key's usage stays narrow and
auditable.

### Future improvement

Structured logging on delivery failure, a delivery status column,
mark-as-read support, a decision on whether or how parents should be
notified, and separating preview-environment Supabase data from production
(the `docs/06-deployment.md` gap).

## Reference diagram
- See evidence/reference-diagram.jpg for the supporting evidence

## Oral defence video
- Link: 

## AI disclosure

See `AI_DISCLOSURE.md`.
