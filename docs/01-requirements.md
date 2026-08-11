# 01 - Requirements Baseline

> **Naming update (2026-08-10):** The project was originally named "IdentifyHub." The client later suggested "Identify Studio Hub" as an alternative; the team settled on **Identify Studio Engine** as the final product name going forward. Historical documents (sprint reviews, individual evidence, the original client brief) may still reference "IdentifyHub" and reflect the project's state at time of writing.

## 1. System overview

Identify Studio Engine is a cross-platform web and mobile application built for Passionate Potential to help students aged 12–18 identify and develop their talents through a structured digital assessment and a personalized learning experience.

Students complete the **IDENTIFY Assessment**, which evaluates their strengths across four development pathways:

- **SMET** - Science, Mathematics, Engineering and Technology
- **Music and Movement**
- **Academia**
- **Creative Art**

> Note: these four category names are a working assumption as of 2026-07-26, pending final confirmation from the client — see ADR-005 in `docs/03-architecture.md`.

Based on assessment results, the system generates a percentage score per pathway, recommends a primary pathway, and highlights secondary strengths. Students are then enrolled in a personalized development program made up of digital lessons, live coaching sessions with mentors, and physical classes organized by Passionate Potential. Every student also receives training in Public Speaking, Emotional Intelligence, and Professional Ethics as part of holistic development.

The platform serves students, parents, mentors, administrators, and the client organization. Students track progress on a personal dashboard, parents monitor their children's development, mentors manage coaching activities and monitor learner performance, and administrators oversee users, content, schedules, and system operations.

**Stack:** 
- React (web)
- React Native + Expo (mobile) 
- FastAPI (backend) 
- Supabase PostgreSQL (database)
- Supabase Auth (authentication)
- Supabase Storage (files)
- Expo Push Notifications + email (communication).



## 2. Stakeholders and user roles

| Role | Description | Needs/Goals |
|------|-------------|-------------|
| Student (12–18) | Primary end user; takes the assessment and follows the resulting development program | Complete the assessment easily, understand their pathway results, access lessons and coaching, track own progress |
| Parent/Guardian | Monitors a linked student's development | Visibility into assessment results, program enrollment, attendance, and progress without managing the program directly |
| Mentor | Delivers coaching sessions and physical classes; referred to as "mentor," never "therapist" | Manage a coaching schedule, view learner performance, log session notes/attendance |
| Administrator | Operates the platform on behalf of Passionate Potential | Manage users, content, pathway curricula, schedules, and overall system configuration |
| Client organization (Passionate Potential) | Owns the IDENTIFY Studio framework and program design | Ensure the platform faithfully implements the IDENTIFY methodology and gives them oversight of outcomes across students |

## 3. Functional requirements

| ID | Requirement | Source | Priority | Acceptance evidence |
|----|-------------|--------|----------|---------------------|
| FR-001 | The system shall allow a student to register/authenticate an account (with parental consent capture, given the 12–18 age range) | Executive Summary, client stakeholder model | High | Successful account creation and login via Supabase Auth |
| FR-002 | The system shall present the IDENTIFY Assessment to a student and record their responses | Executive Summary | High | Assessment attempt stored against student ID |
| FR-003 | The system shall calculate percentage scores for each of the four pathways (SMET, Music and Movement, Academia, Creative Art) from assessment responses | Executive Summary | High | Score breakdown matches IDENTIFY Studio scoring rules |
| FR-004 | The system shall recommend a primary pathway and surface secondary strengths based on the scores | Executive Summary | High | Recommendation displayed and persisted with the assessment result |
| FR-005 | The system shall enroll a student in a personalized development program (digital lessons, live coaching, physical classes) based on their recommended pathway | Executive Summary | High | Enrollment record created and visible on student dashboard |
| FR-006 | The system shall provide all students with training modules for Public Speaking, Emotional Intelligence, and Professional Ethics regardless of pathway | Executive Summary | Medium | Modules appear in every student's program |
| FR-007 | The system shall provide a student dashboard showing assessment results, enrolled program, and progress | Executive Summary | High | Dashboard renders current progress data for the logged-in student |
| FR-008 | The system shall allow a parent to link to a student account and view (read-only) that student's progress | Executive Summary | High | Parent view reflects the linked student's data without edit access |
| FR-009 | The system shall allow a mentor to view and manage their coaching schedule and sessions | Executive Summary | High | Mentor can see assigned sessions and mark them complete |
| FR-010 | The system shall allow a mentor to record performance/progress notes for learners in their sessions | Executive Summary | Medium | Notes persist and are visible on the relevant student's record |
| FR-011 | The system shall allow an administrator to manage user accounts (students, parents, mentors) | Executive Summary | High | Admin can create, edit, deactivate accounts |
| FR-012 | The system shall allow an administrator to manage content, curricula, and schedules | Executive Summary | Medium | Admin can create/update lesson and class schedule entries |
| FR-013 | The system shall send notifications (push via Expo and email) for key events such as assessment completion, enrollment, and upcoming sessions | Executive Summary | Medium | Notification triggered and delivered on the relevant event |

## 4. Non-functional requirements

| ID | Quality attribute | Requirement | Measurement/acceptance evidence |
|----|-------------------|-------------|---------------------------------|
| NFR-001 | Security | Authentication and authorization shall be enforced via Supabase Auth, with role-based access separating student, parent, mentor, and admin views | Penetration/role test confirms no cross-role data access |
| NFR-002 | Usability | The interface shall be appropriate for a 12–18 audience: clear language, low cognitive load, mobile-first for students | Usability review/testing with target age group |
| NFR-003 | Performance | Core pages (dashboard, assessment) shall load within 3 seconds on a typical mobile connection | Load-time measurement in staging |
| NFR-004 | Availability | The platform shall target 99% uptime during active school terms | Uptime monitoring over a term |
| NFR-005 | Data privacy | Student data (minors) shall be stored and handled in compliance with applicable data protection expectations, with parental visibility controls | Data model review confirms consent and access-control fields |
| NFR-006 | Portability | The mobile app shall run on both iOS and Android via Expo; the web app shall support current major browsers | Smoke test across target platforms |
| NFR-007 | Maintainability | Backend and data layer shall follow a documented schema so future features (e.g., new pathways) can be added without breaking existing data | Schema documentation reviewed by team |

## 5. Use cases

### UC-001: Complete IDENTIFY Assessment
- Primary actor: Student
- Goal: Receive a pathway recommendation based on assessed strengths
- Preconditions: Student is registered and authenticated
- Main flow: Student starts assessment → answers all sections → system scores each pathway → system displays primary pathway and secondary strengths
- Alternative flows: Student exits mid-assessment and resumes later; system flags incomplete responses and blocks scoring until complete
- Postconditions: Assessment result stored; student enrolled in the recommended program

### UC-002: Monitor child's progress
- Primary actor: Parent/Guardian
- Goal: View a linked student's assessment results and program progress
- Preconditions: Parent account is linked to a student account
- Main flow: Parent logs in → selects linked student → views dashboard summary (pathway, enrolled program, attendance/progress)
- Alternative flows: No student linked yet → system prompts parent to complete linking
- Postconditions: None (read-only view)

### UC-003: Manage coaching sessions
- Primary actor: Mentor
- Goal: Run and track coaching sessions for assigned learners
- Preconditions: Mentor is authenticated and has assigned sessions
- Main flow: Mentor views schedule → opens a session → marks attendance → records performance notes
- Alternative flows: Session rescheduled/cancelled by admin; mentor notified
- Postconditions: Session status and notes updated and visible to admin

### UC-004: Administer platform users and content
- Primary actor: Administrator
- Goal: Keep users, content, and schedules current
- Preconditions: Admin is authenticated
- Main flow: Admin selects a management area (users/content/schedule) → makes changes → system saves and applies changes
- Alternative flows: Validation error on conflicting schedule → admin corrects and resaves
- Postconditions: Change reflected across relevant student/mentor/parent views

## 6. User stories

| Story ID | User story | Priority | Size | Source | Related use case |
|----------|------------|----------|------|--------|------------------|
| US-001 | As a student, I want to take the IDENTIFY Assessment, so that I can discover my primary talent pathway | High | 8 | Executive Summary | UC-001 |
| US-002 | As a student, I want to see my pathway scores and secondary strengths, so that I understand my results | High | 3 | Executive Summary | UC-001 |
| US-003 | As a student, I want a dashboard of my enrolled program and progress, so that I can track my development over time | High | 5 | Executive Summary | UC-001 |
| US-004 | As a parent, I want to view my child's assessment results and progress, so that I can support their development | High | 5 | Executive Summary | UC-002 |
| US-005 | As a mentor, I want to see my coaching schedule, so that I can prepare and show up for sessions | High | 3 | Executive Summary | UC-003 |
| US-006 | As a mentor, I want to record notes on a learner's performance, so that their progress is tracked over time | Medium | 3 | Executive Summary | UC-003 |
| US-007 | As an administrator, I want to manage user accounts, so that I can onboard and offboard students, parents, and mentors | High | 5 | Executive Summary | UC-004 |
| US-008 | As an administrator, I want to manage the class/coaching schedule, so that sessions don't conflict and mentors know where to be | Medium | 5 | Executive Summary | UC-004 |
| US-009 | As a student, I want to receive a notification when my assessment results are ready, so that I don't have to keep checking manually | Medium | 2 | Executive Summary | UC-001 |

## 7. Acceptance criteria

| Story ID | Acceptance criteria |
|----------|---------------------|
| US-001 | Given a logged-in student with no prior assessment, When they complete all assessment sections, Then the system stores their responses and generates pathway scores |
| US-002 | Given a completed assessment, When the student opens their results, Then they see a percentage score for each of the four pathways and one clearly marked primary pathway |
| US-003 | Given an enrolled student, When they open their dashboard, Then they see their current program, completed vs. upcoming lessons/sessions, and overall progress |
| US-004 | Given a parent linked to a student, When they open the parent view, Then they see that student's results and progress but cannot edit any data |
| US-005 | Given an authenticated mentor with assigned sessions, When they open their schedule, Then they see all upcoming sessions with date, time, and assigned learners |
| US-006 | Given a mentor in an active session, When they add a performance note, Then the note is saved and viewable on that student's record by the mentor and admin |
| US-007 | Given an authenticated admin, When they create/edit/deactivate a user account, Then the change takes effect immediately and is reflected in that user's access |
| US-008 | Given an authenticated admin, When they schedule a class or session, Then the system prevents double-booking a mentor or venue for overlapping times |
| US-009 | Given a student whose assessment has just been scored, When scoring completes, Then a push and/or email notification is sent within a defined time window (e.g., 1 minute) |

## 8. Traceability matrix

| Requirement ID | User story | Issue link | Test link/evidence | Status |
|----------------|------------|------------|--------------------|--------|
| FR-002, FR-003 | US-001 | # | | Proposed |
| FR-003, FR-004 | US-002 | # | | Proposed |
| FR-005, FR-007 | US-003 | # | | Proposed |
| FR-008 | US-004 | # | | Proposed |
| FR-009 | US-005 | # | | Proposed |
| FR-010 | US-006 | # | | Proposed |
| FR-011 | US-007 | # | | Proposed |
| FR-012 | US-008 | # | | Proposed |
| FR-013 | US-009 | # | | Proposed |

## 9. Glossary

| Term | Definition |
|------|------------|
| IDENTIFY Assessment | The structured digital assessment students complete to evaluate their strengths across the four pathways |
| IDENTIFY Studio | Passionate Potential's proprietary framework underlying the assessment methodology and program design |
| Pathway | One of four development tracks a student can be recommended into: SMET, Music and Movement, Academia, Creative Art |
| SMET | Science, Mathematics, Engineering and Technology — one of the four pathways |
| Primary pathway | The pathway with the highest assessment score, recommended as the student's main development track |
| Secondary strength | A pathway other than the primary one where the student also scored notably, highlighted alongside the recommendation |
| Mentor | Passionate Potential coach who delivers coaching sessions and physical classes; this term is used in place of "therapist" throughout the project |
| Development program | The personalized combination of digital lessons, live coaching, and physical classes a student is enrolled in after assessment |
| Passionate Potential | The client organization; note the source SRS uses "Passionate Potential" (singular) — confirm against the official client name "Passionate Potentials" before finalizing |