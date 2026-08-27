# IA3 - Use-Case-to-Story Traceability Card

## Student details

- Student name: Richmond Kweku Korsah
- Student ID: 22305188
- GitHub username: richmondkorsah
- GitHub individual assignment repository URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-individual-engineering-evidence-portfolio-2026-richmondkorsah
- Team name: Cache Crew
- Project title: IDENTIFYHub
- Client/project domain: Education
- Date submitted: 12th July, 2026

## 1. Selected use case

- Use case name: Student Sign in / Authentication Flow
- Source evidence: Client Discovery Session | Issue [#8](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/8)
- Why this use case matters to the client: The information which will be recorded are personal and tied to an individual. Therefore there is a need to keep is private and the authentication flow solves that issue by keeping each individual behind a security wall. Without authentication the data has no integrity.

## 2. Use case card

- Actor: Student
- Goal: Log in successfully and reach their personal dashboard showing their results.
- Trigger: Student opens the IDENTIFYHub login page and submits their email and password
- Preconditions: Student has an existing verified account (registered and email-verified) in the system

### Main success flow

1. Student navigates to the IDENTIFYHub login page.
2. Student enters their registered email and password.
3. System validates the credentials against stored (hashed) account data.
4. System creates an authenticated session and redirects the student to their personal dashboard with their IDENTIFY Studio results.

### Alternate flow

1. Student clicks "Forgot password" instead of entering credentials, triggering a password-reset email flow.
2. After resetting their password, the student is returned to the login page to sign in with the new credentials.

### Exception / failure flow

1. Student enters an incorrect email or password; system rejects the attempt and shows a generic "invalid credentials" error (without revealing which field was wrong).
2. Student exceeds a set number of failed attempts; system temporarily rate-limits or locks further attempts from that account/IP.

### Postconditions

- On success: student has an active authenticated session and can access role-appropriate IDENTIFYHub features.
- On failure: no session is created and the account state (locked/unlocked) is updated if the failure threshold was reached.

## 3. User story

As a student user, I want to securely log into IDENTIFYHub with my email and password, so that I can access my personal IDENTIFY Studio diagnostic results and academic development recommendations.

## 4. Acceptance criteria

### AC1 - Successful path

Given a registered student enters their correct email and password, when they submit the login form, then the system authenticates them and redirects them to their personal dashboard within 2 seconds.

### AC2 - Error or exception path

Given a student enters an incorrect email or password, when they submit the login form, then the system displays a generic "invalid credentials" message, does not create a session, and does not reveal whether the email or the password was incorrect.

## 5. Non-functional requirement link

- NFR category: Security

- NFR statement: All login credentials must be sent over HTTPS and passwords must be stored using a strong hashing algorithm and the system must respond to a login request within 2 seconds under normal load.

- Why it matters for this use case: Authentication is the entry point that protects sensitive, personally identifiable diagnostic data. Weak transmission or storage of credentials would expose students' academic profiles to interception or leakage, directly undermining the client's trust and the platform's core privacy obligation.

## 6. GitHub issue link

- Team repository issue title: IA3 - Tracability Card
- Team repository issue URL: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/14

## 7. Test idea

- Test name: Login test
- Input/context: POST request to the login endpoint with a registered student's correct email and password.
- Expected result: HTTP 200 response with a valid session JWT returned, and the student is able to retrieve their own dashboard data on the next request using that token.

## 8. Request-flow thinking

- Device/interface: Mobile App
- Route/screen/endpoint: Login screen (frontend) &rarr; POST /auth/login (backend API)

- Data sent: Student email and password

- Validation point: Backend validates that email/password fields are present and correctly formatted, then compares the submitted password against the stored password hash for that account

- Database table, collection or external service touched: Users/accounts table holding student email, hashed password, and verification/lock status
- Response returned: On success: JSON response containing a session token/JWT and basic profile info.
  On failure: JSON error response with a generic invalid-credentials message

- Failure point: On success: JSON response containing a session token/JWT and basic profile info. On failure: JSON error response with a generic invalid-credentials message

- Security/privacy concern: Credentials must never be logged in plain text and error messages must not disclose whether the email or password specifically was wrong. Session tokens must be short-lived and transmitted only over HTTPS

## 9. AI disclosure

- AI used? Yes/No: Yes
- Tool used, if any: Claude AI
- What AI helped with: Drafting a structure to be completed with the important detials
- What I changed: I added all the information needed to complete the deliverable
- What I personally verified: Confirmed that the draft matches the expectations of the deliverable

## 10. Integrity declaration

I understand the use case, user story, acceptance criteria, traceability links and request-flow reasoning submitted here, and I can explain them orally if called upon.

Typed name: Richmond Kweku Korsah
