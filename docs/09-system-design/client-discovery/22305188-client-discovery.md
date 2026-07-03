# IA2 - Client Interview Evidence and Requirement Transformation Memo

**Course:** DCIT 208 - Software Engineering
**Assignment:** IA2 - Client Interview Evidence and Requirement Transformation Memo
**Name:** Richmond Kweku Korsah
**Student ID:** 22305188
**Team:** Cache Crew
**Project:** IDENTIFYHub
**Team Repository:** https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew
**Individual Portfolio Repository:** https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-individual-engineering-evidence-portfolio-2026-richmondkorsah
**Date:** 2nd July, 2026

---

## Section A: Discovery Questions

1. Walk me through what happens from a student's first intake to when they're placed into a category (SMET, Arts, Movement, Academic Excellence) — who's involved, and in what order?
2. What do coaches currently use to record and track a student's progress and quiz results (paper, spreadsheets, something else)?
3. Where in that process do things most often get delayed, duplicated, or lost?
4. If you could remove one manual, repetitive task from a coach's week, what would it be?
5. What information do you need to capture about each student during onboarding and the quiz process, and how is it structured today?
6. Who needs access to a student's profile and quiz history, and does that access ever need to change over time (e.g. coach reassigned, parent requesting a report)?
7. Six months after this system launches, what would make you say it was worth it?
8. Is there a number or outcome you'd use to measure success (e.g. more accurate category matches, time saved per intake, better student engagement)?
9. Since this involves personal data on minors (ages 13–18), what privacy or confidentiality rules must the system follow, and who's currently responsible for enforcing them?
10. What should happen if a student's quiz session is interrupted, or their answers tie between two categories — how is that handled today, informally?
11. Does the categorization model itself ever get revised, and if so, how should that affect students already placed in a category?
12. Besides coaches, who else ever needs to see a student's category result (parents, school, funders), and in what form?


## Section B: Interview/Observation Evidence

- **Client Name:** Ms. Rachelle Annoh
- **Date:** 1st July, 2026
- **Time:** 8:30pm
- **Evidence type:** WhatsApp

In the meeting with the client, we discussed the questions above to come to a common ground so that we could have a fair understanding of what to build for the client. We spoke about their current workflow, pain points, data collection, success criteria, security and privacy, and how to handle failure conditions. We also asked what other features they want to see implemented in the mobile app. The client also made it clear that we should consider adding a web app to what we had already decided on.



## Section C: Requirement Transformation

**Raw client statement:**
> "A parent or school first registers the student and books an assessment. An administrator creates the student's profile and assigns a therapist. During the assessment, the therapist follows the IDENTIFY Studio diagnostic framework, records observations, assessment scores, and notes. After reviewing the results, the therapist determines the student's needs and prepares an individualized intervention plan. The plan is reviewed if necessary and then shared with the parent, after which therapy sessions begin."


**Functional requirement:**
The system shall automatically generate a formatted assessment/progress report from existing student data, without requiring the mentor to retype information.

**Non-functional requirement:**
Report generation shall complete within a few seconds of the request, not the several hours it currently takes manually.

**User story:**
As a mentor, I want to generate a student's report with one click, so that I don't have to manually compile it from scratch each time.

**Acceptance criteria:**
1. Given an assessment is marked complete, a "Generate Report" action produces a downloadable file within a few seconds.
2. Given the report is generated, it includes all required fields (personal info, scores, notes, plan, recommendations).
3. Given the underlying data is edited after a report was generated, regenerating the report reflects the updated data (not a stale version).
4. Given a report is requested for an incomplete assessment, the system blocks generation and shows a clear message.

**API/interface implication:**
`POST /assessments/{id}/report` → triggers report generation and returns a downloadable file or link.

**Data implication:**
Report content should be built from a separate template/format layer, not hard-coded into the raw data schema, so formatting changes don't require changing the underlying student/assessment data model.

**Test idea:**
Edit an assessment's data after a report was already generated, regenerate it, and confirm the new report reflects the edit rather than showing old data.

**Open question:**
Does the client have an existing report template or branding (letterhead, layout) they want replicated exactly, or is the team free to design a new standard format?



## Section D: Reflection

Going into the client meeting, my assumption was that Passionate Potentials simply needed a management system — something to digitize records, track attendance, and store student information in one place, replacing their paper forms and spreadsheets. This assumption wasn't wrong, but it was incomplete.

The conversation revealed that the client's needs went well beyond basic record-keeping. She already has an existing diagnostic framework, IDENTIFY Studio, and a curriculum she works within. What she actually needed was a system that could integrate with that framework, not replace or work around it. More importantly, she wants the system to actively support clinical decision-making — helping her identify each student's strengths and weaknesses based on assessment data, and eventually using that data to guide career-path recommendations for students. That reframed the project for me, from "build a database with a nice interface" to "build a tool that supports diagnostic reasoning and long-term student development."

This shifted how I think about the system's core value. A generic management system optimizes for storage and retrieval. What the client actually wants optimizes for insight — surfacing patterns in a student's diagnostic history that a mentor might not immediately connect on their own, and eventually turning years of assessment data into something forward-looking rather than just a record of the past.

It also changed how I'll approach requirements gathering going forward. My first instinct was to ask "what data do you need to store and access," but the more valuable question turned out to be "what decisions do you need this data to help you make." That distinction — between a system that holds information and one that actively supports a mentor's judgment — is now central to how our team is scoping IDENTIFYHub.



## Section E: AI Disclosure

I used AI assistance. The tool, purpose, prompt summary, output accepted/rejected, and verification steps are documented below. I understand that I must be able to explain and defend every part of this submission.

| Date | Tool | Purpose | Prompt Summary | Output Used | Output Rejected | Verification |
|---|---|---|---|---|---|---|
| 2–3 July 2026 | Claude (Anthropic) | Help structure and phrase the requirement transformation and reflection sections | Asked for help transforming a raw client statement into a functional requirement, NFR, user story, acceptance criteria, API/data implications, test idea, and open question; also asked for help phrasing a personal reflection based on my own stated assumptions | Structured phrasing of the requirement transformation categories; helped organize the reflection I had already drafted in my own words | Any generic/placeholder content not grounded in my actual interview notes | Cross-checked every requirement, criterion, and claim against the original client interview Q&A before inclusion; reflection content is based on my own stated assumption and experience, not AI-generated opinion |