# Architecture Decision Record

## Student and Project Identification

- Full name: Richmond Kweku Korsah
- Student ID: 22305188
- Team name: Cache Crew
- Project title: IDENTIFYHub
- Team repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
- Individual assignment repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/ia4-architecture-decision-record-and-failure-walkthrough-richmondkorsah
- Related team GitHub issue URL: [Issue #21](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/20)
- Related requirement/NFR ID: NFR-01, NFR-02

## ADR Title and Status

- Title: ADR-003 (Individual Analysis): Use Supabase (Managed PostgreSQL + Identity) as the Core Data Store and Identity Boundary for IDENTIFYHub
- Status: Accepted
- Date: 20th July, 2026

## Context

IDENTIFYHub collects assessment responses and generates programme/career recommendations for Junior and Senior High School students on behalf of Passionate Potentials. Two things make the data layer decision consequential:

- **Functional requirement:** the system must store nested, relational entities (users, student profiles, assessments, questions, responses, recommendations) with referential integrity (a response must belong to a real question and a real student).
- **Non-functional requirement / client constraint:** the subjects are minors. Passionate Potentials needs assurance that a student can only ever see their own results, and that a teacher can only view and not alter the records of students in their own cohort. Building that access-control layer correctly, from scratch, is a security-critical task the team cannot afford to get wrong or spend weeks re-implementing.
- **Team constraint:** the semester deadline and little to intermediate expertise of team members.

## Assumptions and Constraints

- Users/devices: Mobile Phones with variable connectivity
- Data/privacy: minimal personal informations plus assessment responses; RLS must guarantee row-level isolation per student and teacher-cohort
- Deployment/cost: Vercel serverless, no funding given
- Team skills: strong in TypeScript/React/Next.js/FastAPI, weak in backend security/auth
- Time/scope: deadline 20th August, 2026
- Expected usage: pilot deployment with Passionate Potentials only


## Alternatives Considered

### Alternative A

Supabase managed PostgreSQL + built-in Auth/RLS (Chosen). Relational database and identity/auth service hosted and managed by Supabase; access control enforced via Postgres Row Level Security policies; JWTs issued by Supabase Auth and validated in Next.js/FastAPI API routes.

### Alternative B

Render (Postgres hosting) + Clerk (managed authentication) (Rejected). Team hosts its Postgres database on Render, separate from a dedicated authentication provider, Clerk, which handles registration, login, session/JWT issuance, and user management as its own managed service. Application code would need to keep Clerk's user records and Render's database rows in sync (e.g. storing a Clerk user ID as a foreign key on the users table) and enforce authorization in the Next.js API layer, since Render's plain Postgres doesn't have Supabase's RLS-to-auth integration out of the box.

## Comparison Matrix

| Criterion | Importance | Alternative A: Supabase (managed) | Alternative B: Render + Clerk | Evidence/Reasoning |
|---|---|---|---|---|
| Client/data fit | High | Relational schema (users, profiles, assessments, responses, recommendations) maps directly onto Postgres with FK constraints, as defined in the D4 schema | Same schema works on Render's Postgres, but user identity lives in Clerk while everything else lives in Render's database, so there are two sources of truth to keep in sync | Splitting identity and data across two providers adds work the single-platform option avoids |
| Security/privacy | High | Row Level Security enforced at the database layer. A bug in application code can't leak another student's row because Postgres itself rejects the query | Clerk handles authentication well, but Render's Postgres has no native link to Clerk, so authorization checks still have to be written and maintained in application code | Clerk solves authentication. It doesn't solve database-level authorization the way Supabase's RLS does |
| Maintainability | High | Auth and session logic is offloaded. Team maintains schema and RLS policies, not a crypto/auth stack, and it's all one platform | Two platforms to maintain and keep in sync, e.g. a Clerk user deleted has to also be reflected in Render's users table | One platform is simpler to keep consistent than two services updating independently |
| Team skill | Medium | Matches team's existing TypeScript/Postgres experience. I've used Supabase before, so setup and RLS policy writing carry less risk of mistakes | Clerk is easy to integrate on its own, but the team has no prior experience wiring Clerk's user IDs into a separate Postgres schema or writing the sync logic between the two | Familiarity with the specific tool matters as much as the tool's individual quality |
| Deployment/cost | Medium | Free-tier managed hosting fits a semester pilot and pairs cleanly with serverless Vercel through connection pooling | Two free/low tiers to manage (Render and Clerk) instead of one, more accounts and environment variables to keep straight | Lower operational overhead with a single vendor |
| Performance/scale | As relevant | Pooled connections suit serverless cold starts, adequate for pilot scale with one NGO | Comparable raw performance, but adds one extra network hop between Clerk auth and the Render database on each authenticated request | Not a differentiator at this scale, but A has one fewer moving part |

## Decision

CacheCrew is going with Supabase for the data store and authentication layer.

## Rationale

Render and Clerk was a real option worth considering. Clerk is a well-regarded, purpose-built auth provider, arguably more polished than Supabase's Auth module on its own, and splitting the data and identity concerns across two services means each one focuses on what it does best.

It lost for two reasons.

First, built-in auth on the same platform as the data. Supabase ships authentication and the database together, with RLS policies that reference the authenticated user directly. Render and Clerk means two separate platforms: application code has to keep a Clerk user ID in sync with a row in Render's users table, and the authorization checks need to be written by hand since Render's Postgres has no native link to Clerk's identity system. That's more integration work and more places for a sync bug to cause a data-access mistake.

Second, familiarity. I've used Supabase before, so the team gets a faster, lower-risk setup than wiring together two services (Render and Clerk) neither of us has combined before, under a semester deadline. Known tooling means fewer surprises during implementation.

A secondary benefit falls out of this choice rather than driving it: because Supabase enforces access control through Row Level Security at the database layer itself, a mistake in a Next.js route handler can't by itself expose another student's data, since the database refuses the query. Render and Clerk doesn't give that for free; authorization would still live in application code. Given IDENTIFYHub handles minors' assessment data, that's a welcome side effect of picking the option the team could actually build correctly and on time, not the main reason it was picked.

It gives the team working, tested auth out of the box on the same platform as the data, on tooling I already know how to use, with RLS-based data isolation as a bonus given how sensitive the data is.

## Consequences and Trade-offs

### Positive consequences

- Database-enforced data isolation for a minors-data application
- No custom auth/crypto code to maintain
- Faster delivery so the team can spend more time on the recommendation engine itself

### Negative consequences / risks

- Vendor lock-in to Supabase's access patterns and pricing tiers
- RLS policies are easy to write incorrectly, for example forgetting a policy on a new table silently defaults to no access, or a misconfigured policy silently over-shares, and these need to be tested per table rather than assumed correct
- Migrating off Supabase later would mean rewriting both the schema access layer and the auth integration
- New work created: an RLS policy and a corresponding test for every table that holds student or response data, plus a documented process for reviewing new tables and policies before merge

### Conditions for revisiting the decision

- Passionate Potentials scaling to a size where Supabase's pricing or connection limits become a bottleneck
- A requirement to self-host for data-residency reasons
- Discovery of an RLS misconfiguration in production that suggests the team needs stricter code-level checks in addition to RLS

## Personal Architecture Sketch

See `/evidence/Architecture_Sketch.jpg`. The decision appears at the data/identity boundary: Supabase Auth issues JWTs consumed by the Next.js/FastAPI API layer, and the Postgres database (with RLS policies) sits behind that layer as the single source of truth for both identity and application data.

## Failure Walkthrough

Scenario: a student finishes a quiz and submits their responses. The request reaches `POST /api/assessment/submit`, and the write to the responses table fails partway through.

1. Normal user action and success path: student answers all questions and taps Submit. The client sends the response payload with a valid Supabase JWT to the assessment-submission endpoint. On success, the API inserts rows into responses, computes a recommendation, inserts into recommendations, and returns a 201 with the recommendation.
2. Component/dependency that fails: the responses insert, or the subsequent recommendations insert, fails partway through, for example a transient Supabase connection-pool timeout or a constraint violation from a malformed question_id.
3. How failure is detected: the Next.js route wraps both inserts in a single database transaction. The failed insert throws, and the transaction rolls back so no partial row is left in responses or recommendations.
4. What the user sees: a generic, non-technical error ("Something went wrong submitting your quiz, please try again") with a retry action. No stack trace or internal error detail is shown to the student.
5. Data at risk: without a transaction, a partial write could leave responses rows with no matching recommendations row, corrupting the student's result history. With the transaction as designed, the risk is limited to the student having to resubmit, with no silent data corruption.
6. What is logged: on the server, student ID (or JWT subject), assessment ID, timestamp, and the underlying database error, but never the raw answer payload or credentials. This goes to a server log or monitoring tool, tagged with a correlation ID returned to the client for support purposes.
7. Mitigation/recovery: the client retries the submission using the same idempotency key, for example a client-generated submission_id sent with the request. The API checks whether a responses set with that submission_id already exists before inserting again, so a retry that actually reached a server that already completed the write doesn't create a duplicate.
8. Test idea: an integration test that forces the recommendations insert to fail after responses succeeds, then checks that the responses rows were rolled back, the client receives a clean error, and resubmitting with the same submission_id doesn't create duplicate rows.

## Verification Plan

**RLS policy tests, one per table that holds student data:**
- Student A cannot SELECT student B's rows in responses or recommendations.
- Student A cannot INSERT/UPDATE rows under student B's student_id.
- Teacher can SELECT rows for students in their own cohort.
- Teacher gets rejected on UPDATE/DELETE of a student's historical assessment record (matches the D4 API contract's 403 response for insufficient permissions).
- Run these against a local Supabase instance in CI, not just manually in the dashboard.

**Walking skeleton:**
- Build `/api/assessment/submit` end to end against real Supabase auth and Postgres, before the recommendation engine logic is fully built out, so the auth/RLS wiring is proven early rather than assumed.
- Confirm a request with no JWT is rejected, a request with a valid JWT for the wrong student is rejected, and a request with a valid, matching JWT succeeds.

**Failure handling test (from Failure Walkthrough):**
- Integration test that forces the recommendations insert to fail after responses succeeds.
- Assert the responses rows were rolled back.
- Assert the client gets a clean, non-technical error.
- Assert resubmitting with the same submission_id doesn't create duplicate rows.
- Add this test to CI so it runs on every PR, not just locally.

**Client review:**
- Confirm with Ms. Rachelle Annoh that the data-minimisation fields (name, age, email, school, class) are actually what Passionate Potentials needs collected, nothing more.

## Related Evidence

- Requirement: Deliverable 4 - Architecture Defense
- GitHub issue: [Issue #21](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/20)
- Pull request or planned PR: PR [#21](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/21)
- Test or test idea: RLS policy tests per table; integration test for the responses/recommendations transaction rollback and idempotent resubmission (see Failure Walkthrough)
- Architecture diagram: [Architecture Sketch](/evidence/Architecture_Sketch.jpg)
- Video URL: https://youtu.be/pBWife9su-E