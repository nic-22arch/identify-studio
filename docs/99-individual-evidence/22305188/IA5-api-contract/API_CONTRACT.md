# API / Interface Contract

## Student and project
- Name: Richmond Kweku Korsah
- Student ID: 22305188
- Team: Cache Crew
- Project title: IDENTIFYHub
- Individual repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia5-api-contract-and-failure-response-walkthrough-richmondkorsah
- Team repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Requirement / user story: US-001 — As a student, I want to take the IDENTIFY Assessment, so that I can discover my primary talent pathway.
- Team issue URL: [Issue #27](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/27)

## Purpose and context
A student submits their completed IDENTIFY Assessment through the platform so the system can calculate pathway scores, recommend a primary pathway, and prepare the student’s personalized development program. The caller is the student-facing web/mobile client, and the provider is the backend API service connected to the assessment scoring engine and the database. This operation is important because it turns assessment answers into a pathway recommendation and supports the project’s non-functional requirement for secure, reliable, and role-based access to student data.

## Operation
- Resource / operation name: Submit IDENTIFY Assessment
- HTTP method or interaction type: POST
- Endpoint path / interface signature: /api/v1/assessments/{attempt_id}/submit
- Authentication requirement: JWT-based authentication is required; the caller must be a logged-in student.
- Authorization rule: Only students may submit their own assessment. Parents, mentors, and admins cannot submit on behalf of another student.

## Request
### Path parameters
| Name | Type | Required? | Meaning |
|---|---|---|---|
| attempt_id | string | Yes | Identifier of the assessment attempt being submitted; the client obtains it from the earlier "start assessment" call and uses it to scope this request to the correct in-progress attempt |

### Query parameters
| Name | Type | Required? | Meaning |
|---|---|---|---|
| _None_ | — | — | This operation does not support filtering, pagination, or optional query-string behaviour; the attempt is fully identified by the path parameter and the authenticated student |

### Headers
| Name | Required? | Meaning |
|---|---|---|
| Authorization | Yes | Bearer token for the authenticated student |
| Content-Type | Yes | application/json |

### Request body
| Field | Type | Required? | Meaning / constraints |
|---|---|---|---|
| answers | array | Yes | Array of question-answer objects for every required question; the student and the attempt are already identified by the auth token and the `attempt_id` path parameter, so they are not repeated here |
| consent_confirmed | boolean | Yes | Must be true for submission to proceed |
| submitted_at | string (ISO 8601) | No | Timestamp for the submission attempt |

See `examples/request.json`.

## Validation and business rules
1. The request must include a valid authenticated student token, and the `attempt_id` in the path must belong to that student. This check is performed by the authentication layer and the API controller.
2. Every required assessment question must have a response before the submission is accepted. This is a format and completeness validation performed by the API validation layer.
3. The assessment attempt identified by `attempt_id` must not already have a completed submission. This is a business-rule check enforced by the application service and database constraint.
4. The submission must include explicit consent confirmation before scoring is allowed. This is a business-rule validation performed by the application service.
5. The backend must reject malformed payloads and return a structured validation error instead of processing partial data. This prevents inconsistent scoring and protects the system from invalid submissions.

## Success response
- Status / outcome: 201 Created
- Meaning: The assessment was accepted, scored, and persisted successfully.
- Response fields: attempt_id, scores (list of `{ pathway, percentage }` objects), primary_pathway, secondary_strengths
- What the interface should display next: The student should see a confirmation message and the pathway recommendation results on their dashboard or results page.

See `examples/success-response.json`.

## Duplicate and retry behaviour
If the same student submits the same assessment twice, the second request should be treated as a conflict and rejected with a duplicate-submission error rather than creating a second result. A unique constraint or duplicate check should prevent duplicate assessment outcomes. Retry is safe only after the client has received a clear response and confirmed whether the first request completed. Retrying without checking the prior state may create duplicate side effects, so the client should use the returned `attempt_id` before retrying.

## Traceability
- Acceptance criteria: Given a logged-in student with no prior assessment, when they complete all assessment sections, then the system stores their responses and generates pathway scores.
- Related tests: CT-01 through CT-07 in the contract test plan.
- Architecture component(s): Student client, API backend service, assessment scoring engine, Supabase PostgreSQL database.
- Related requirement/user story: US-001 and FR-002/FR-003 from the team requirements baseline.
