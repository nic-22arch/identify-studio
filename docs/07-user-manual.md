# 07 - User Manual

## 1. System overview

Identify Studio Engine is a platform for Passionate Potential that helps students aged 12–18 discover and develop their talents. A student takes the **IDENTIFY Assessment** — a short questionnaire covering four development pathways (SMET, Music and Movement, Academia, Creative Art) — and the system scores their answers, recommends a primary pathway, and highlights secondary strengths. Based on that result, the student is automatically enrolled in a personalized program: digital lessons, mentor coaching sessions, timed quizzes, and mentor-assigned work, plus three modules every student takes regardless of pathway (Public Speaking, Emotional Intelligence, Professional Ethics).

Four kinds of people use the system, each with a different view of it:

- **Students** take the assessment, follow their program, take quizzes, and submit assignments.
- **Parents** get read-only visibility into a linked child's results and progress.
- **Mentors** run coaching sessions, record notes, author quizzes and assignments, and grade student work.
- **Administrators** manage every account, the question bank, the module/lesson catalog, session scheduling, and can correct or override records when something needs fixing.

## 2. Getting started

- **Students and parents**: install the mobile app (React Native/Expo — iOS and Android). <!-- TODO (team): app store links / installation instructions once published. -->
- **Mentors and administrators**: sign in through the web dashboard at <!-- TODO (team): the deployed web URL --> or use the same mobile app (mentor/admin have mobile screens too, in addition to the web dashboard).
- Everyone starts at a role-select screen ("I'm a Student", "I'm a Parent", "I'm a Mentor", "I'm an Admin") and either signs in or creates a new account from there.

### Creating an account

1. Choose your role and tap/click **Sign Up**.
2. Fill in your name, email, and a password (minimum 8 characters).
3. **Students only**: you'll also be asked for your date of birth and a parent/guardian's email, and must confirm a parent/guardian has agreed to your registration (NFR-005 — this is age-gated, 12–18).
4. **Mentors and admins**: after submitting, your account is created but stays **pending** until an existing administrator approves it — you'll see a "pending approval" message and can't sign in yet.
5. **Everyone**: after submitting, check your email for a confirmation link. **You cannot sign in until you click it.** This is a security requirement — an account with an unconfirmed email has no access to anything, regardless of role.

Once your email is confirmed (and, for mentor/admin, an administrator has approved you), sign in with your email and password.

## 3. User roles

### Student

- Take the IDENTIFY Assessment (once) and see your primary pathway and secondary strengths.
- View your dashboard: enrolled program, module/lesson progress.
- Take quizzes attached to your lessons — some are timed (a countdown shows once you start; the quiz auto-submits whatever you've answered when time runs out).
- View "My Grades" (Profile → My Grades) — quiz scores and grade history.
- View and complete assignments a mentor has assigned to you: read instructions, download any attached files, submit your own work (with your own file attachments if needed), and see your score/feedback once graded. You can resubmit right up until it's graded.
- Manage notifications, profile, and account settings.

### Parent

- Link to your child's account (an administrator sets this up — you can't self-link).
- View your linked child's assessment result, enrolled program, and progress — **read-only**, no editing.
- See which mentor is assigned to your child.

### Mentor

- View your assigned students and their dashboards.
- Manage your coaching session schedule; mark sessions complete; record and review session notes.
- Author quizzes for lessons (optionally timed) and grade student submissions.
- Create assignments targeted at specific students, with file attachments; review and grade what students submit.
- Receive/send notifications relevant to your students.

### Administrator

- Manage every user account: create, edit, deactivate/reactivate, and approve pending mentor/admin self-registrations.
- Manage the question bank (including bulk import from a `.docx` file), the program-module/lesson catalog, and skills.
- Schedule mentor sessions (the system prevents double-booking a mentor or venue).
- Manage parent↔student and mentor↔student links: create, reassign, or remove them.
- View session notes for any session, and any student's dashboard.
- Override a student's scored assessment result if it needs correcting.
- Send notifications/announcements to one user, one role, or everyone.

## 4. Main tasks

### Task: Take the IDENTIFY Assessment (student)

1. After signing in for the first time, you'll land on your home screen with a "Take the IDENTIFY Assessment" prompt.
2. Answer every question — a mix of rating-scale and multiple-choice items.
3. Submit. The system scores your answers immediately and shows your primary pathway and secondary strengths.
4. You're automatically enrolled in the matching program — check your dashboard to see it.

### Task: Take a quiz (student)

1. From a lesson, tap the quiz attached to it.
2. If it's timed, a countdown starts the moment you begin — it's shown at the top of the screen and turns coral under a minute remaining.
3. Answer the questions and tap Submit — or let the timer run out, and whatever you've answered submits automatically.
4. Once your mentor grades it, your score and feedback appear under "My Grades".

### Task: Submit an assignment (student)

1. Open Assignments and select one.
2. Read the instructions and rubric (if provided) and download any files your mentor attached.
3. Tap Submit — this creates your submission record. You can then attach your own files.
4. You can keep adding/removing files and resubmit right up until your mentor grades it; after grading, your submission (and its attachments) become read-only.

### Task: Link a parent or mentor to a student (admin)

1. Go to Links (mobile: Admin → Links; web: sidebar → Links).
2. Choose Parent or Mentor, pick the account and the student, and create the link.
3. To change who a link points to, use Reassign on the existing link rather than deleting and recreating it.

### Task: Schedule a mentor session (admin)

1. Go to Sessions and create a new session: pick the mentor, student, date/time, duration, and venue.
2. If the mentor or venue is already booked for an overlapping time, the system rejects it — pick a different time or venue.

### Task: Create an assignment (mentor)

1. Go to Assignments → New.
2. Fill in a title, instructions, an optional rubric (free text), and a due date.
3. Select which of your students it's targeted at.
4. Optionally attach files.
5. Create it. Students you targeted can now see and submit against it.

### Task: Grade a submission (mentor)

1. Open the assignment (or, for quizzes, the Grading queue) and select a student's submission.
2. Review what they submitted (and any attached files).
3. Enter a score and optional feedback, then submit the grade. The student is notified automatically.

### Task: Broadcast an announcement (admin)

1. Go to Announcements.
2. Choose a target: one specific user, everyone with a given role, or everyone.
3. Write the message and send. It appears in each recipient's in-app notifications immediately.

## 5. Troubleshooting

| Problem | Likely cause | Solution |
|---|---|---|
| Can't sign in right after registering | Email not confirmed yet | Check your inbox (and spam folder) for the confirmation link and click it before trying to sign in. |
| Signed up as mentor/admin but still can't sign in after confirming email | Account is pending administrator approval | An existing administrator needs to approve your account (Admin → Users → Pending approvals). |
| "My Grades" looks empty | You haven't completed the IDENTIFY Assessment / aren't enrolled yet, or haven't taken any quizzes yet | Take the assessment first (see Task above) — grades only appear once you have real quiz submissions or an active enrollment. |
| A quiz auto-submitted before I finished | Its time limit ran out | Timed quizzes always auto-submit whatever's answered when the countdown reaches zero — this is intentional, not a bug. Start earlier next time if you need the full window. |
| Can't create a session — "double booking" error | The mentor or venue already has a session scheduled for an overlapping time | Pick a different time, mentor, or venue. |
| Parent can't see their child's data | No parent–student link exists yet | An administrator needs to create the link (Admin → Links). |
| Assignment attachments won't upload/delete anymore | The submission has already been graded | Attachments are locked once a mentor grades a submission — this is intentional; contact your mentor if it needs to be reopened. |

## 6. Support and handoff


For anything not covered here:

- **Product/feature questions**: contact your team's designated client liaison.
- **Bugs or technical issues**: file a GitHub issue in this repository using the Defect template.
- **Architecture, deployment, and known limitations**: see `docs/03-architecture.md` (18 ADRs covering every non-obvious design decision) and `docs/08-final-handoff.md`.
