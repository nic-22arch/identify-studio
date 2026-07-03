# 00 - Client Brief and Problem Statement

## 1. Project title
- IDENTIFYHub

## 2. Client background

- **Client name:** Ms. Rachelle Annoh
- **Organization/business:** Passionate Potential
- **Client contact person:** Dogbe Nicole Eyram
- **Client contact method:** Whatsapp
- **Intended users:** Teachers and Students

## 3. Problem statement

Describe the real-world problem without jumping immediately to a technical solution.Mrs. Rachelle Annoh of Passionate Potential has identified a critical gap in early academic support systems for Junior High School (JHS) students. Many students struggle academically without clear insight into their strengths, weaknesses, and overall learning capabilities. This often leads to poor academic performance, low confidence, and difficulty progressing effectively through their educational journey.

Currently, there are limited tools that can systematically assess a student’s academic level, identify learning challenges,and provide structured feedback that helps guide improvement. Additionally, SHS course selection is often done without proper academic profiling, resulting in mismatched programme choices that do not reflect the student’s true abilities. 

The client therefore requires a digital academic diagnostic system that evaluates students’ performance to determine their learning level, highlight strengths and weaknesses, and provide personalized academic recommendations for improvement. As a secondary feature, the system shosystem uld also suggest suitable SHS programme pathways based on the student’s academic profile. The solution should be user-friendly, accessible, and designed to support students, teachers, and parents in making informed educational decisions.accessible, and designed to support students, teachers, and parents in making informed educational decisions.


## 4. Current process

A parent or school first registers the student and books an assessment. An administrator creates the student's profile and assigns a therapist. During the assessment, the therapist follows the IDENTIFY Studio diagnostic framework, records observations, assessment scores, and notes. After reviewing the results, the therapist determines the student's needs and prepares an individualized intervention plan. The plan is reviewed if necessary and then shared with the parent, after which therapy sessions begin.

They mainly use paper assessment forms, Microsoft Excel spreadsheets, Microsoft Word reports, and physical student folders. Some therapists also keep personal notes.


## 5. Intended users

### Administrators
- Register students, assign mentors, manage access, and oversee scheduling. Need visibility across all records and a way to track duplicates and system metrics.

### Mentors
- Record assessments, view a student's full history, generate reports, and get flagged on conflicting or incomplete data. Need the system to support their day-to-day diagnostic work, not just store data.

### Managers
- Oversee mentors and students at a summary level. Need visibility into outcomes and metrics, without necessarily editing diagnostic data directly.

### Parents/Guardians
- See only their own child's reports and progress. Need timely updates and to be asked for consent before info is shared with a school.

### Students
- Not direct system users, but their data must stay accurate and private — and eventually help identify their strengths, weaknesses, and career-path fit.


## 6. Proposed solution summary

IDENTIFYHub is a mobile and web app that replaces Passionate Potentials' paper forms, spreadsheets, and Word documents with one digital system. Admins can register students and assign mentors, mentors can record assessments and generate reports in one click, and parents get timely updates on their child's progress, all while keeping student records secure and only visible to the right people. The system is also built to grow into a tool that helps identify each student's strengths and weaknesses and eventually support career-path guidance.


## 7. **Client Value**

- Cuts documentation time by roughly half and turns report writing from hours into minutes by auto-generating reports from data already entered

- Reduces staff time spent on repetitive paperwork, freeing mentors to focus on students rather than admin work

- Flags duplicate student records and conflicting data entries before they become a problem, instead of catching errors after the fact

- Replaces scattered paper folders and spreadsheets with one searchable, centralized student record

- Faster scheduling, faster assessments, and quicker turnaround on plans mean students get support sooner

- Gives admins and managers real visibility into how the organization is performing, plus ready-made reports for parents, schools, and funders

- Lays the groundwork for a system that doesn't just store records but actively helps mentors make better decisions and eventually supports students' long-term development, including career guidance


## 8. Constraints

- Fixed academic semester timeline with weekly deliverables

- No budget for paid infrastructure or licenses. It must run on free/low-cost tiers suitable for an NGO

- Inconsistent internet connectivity for some staff. The system should tolerate slower connections

- Standard consumer laptops and phones only. No specialized or high-end hardware to assume

- Limited client meeting time with Ms. Annoh. Discovery and validation sessions must be scheduled in advance and used efficiently

- Sensitive student diagnostic data must support confidentiality, role-based access, and possible compliance with Ghana's data protection requirements.

- Existing records scattered across paper, Excel, and Word with no consistent structure — migration will require manual cleanup, not simple automated import

## 9. Risks

| # | Risk | Severity | Owner | Mitigation |
|---|---|---|---|---|
| 1 | Requirement changes (client's vision keeps expanding) | Medium | Product/Client Manager | Freeze core scope after IA2; log new requests as backlog for Phase 2 |
| 2 | Supabase/backend limits (free tier storage, auth, or rate limits) | Low | DevOps lead | Monitor usage, plan for tier upgrade if needed |
| 3 | UI complexity (too many fields/roles for a simple mentor workflow) | Medium | UX lead | Simplify forms; prioritize mentor/admin core flows first |
| 4 | Team coordination across 7 members with different availability | Medium | All | Weekly team meetings, clear role ownership |
| 5 | Backend/frontend integration failure | Medium | Developers | Early API contract testing between frontend and backend |
| 6 | Assessment/scoring logic errors (conflicting data not caught correctly) | Medium | QA lead | Write test cases for conflict-detection and validation rules |
| 7 | Data privacy issues (sensitive student diagnostic data exposed) | High | Architect / Security lead | Enforce RBAC, encryption, and audit logging from day one |
| 8 | Schedule delays (fixed weekly deliverables, no timeline flexibility) | High | Product/Client Manager | Agile sprint control, prioritize MVP over stretch features |
| 9 | Client unavailability (limited meeting time with Ms. Annoh) | Medium | Product/Client Manager | Async updates via email/WhatsApp; batch questions per meeting |
| 10 | Framework versioning errors (old assessments break when IDENTIFY Studio model updates) | Medium | Backend lead | Design versioned data model early; test old-vs-new framework linkage |


## 10. Evidence

All links, diagrams and illustrations are attached to the pdf document uploaded to Sakai.
The meeting notes will not be uploaded for the sake of confidentiality for it contains personal and sensitive information