# Sprint Review and Retrospective

## Sprint number
Sprint 1

## Sprint dates
18 July 2026 – 24 July 2026

## Sprint goal

Develop the first functional prototype of IDENTIFYHub by setting up the project architecture, implementing the backend foundation, establishing version control workflows, and creating the initial authentication and health-check APIs.

## Planned work

| Story/Issue | Planned? | Owner | Story points |
|-------------|----------|-------|---------------|
| Set up FastAPI backend | Yes | Team | 5 |
| Create project folder structure | Yes | Team | 3 |
| Implement authentication scaffold | Yes | Team | 5 |
| Create health check endpoint | Yes | Team | 2 |
| Configure GitHub repository and workflow | Yes | Team | 3 |
| Configure Supabase integration | Yes | Team | 5 |
| Implement automated testing | Yes | Team | 3 |

## Completed work

| Story/Issue | Completed? | Evidence/PR | Notes |
|-------------|------------|--------------|-------|
| FastAPI backend scaffold | Yes | PR [#22](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/23) | Basic backend structure created |
| Project folder structure | Yes | PR [#22](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/23) | Organized modules |
| Authentication endpoints | Yes | PR [#22](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/23) | Scaffold only |
| Health check endpoint | Yes | PR [#22](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/23) | Working |
| GitHub workflow | Yes | Repository | Configured |
| Supabase integration | No | N/A | Deferred |
| Automated tests | No | N/A | Not yet implemented |

## Functionality available at end of sprint

A working FastAPI backend, structured architecture, health check endpoint, initial authentication module, GitHub workflow, and a foundation for future Supabase integration.

## Changes to requirements/user stories

No major user stories changed. Supabase integration and automated testing were carried over to the next sprint.

## Testing and quality evidence

- CI runs: Configured but currently failing due to missing Supabase configuration.
- Test results: Manual verification completed; no automated tests.
- Review evidence: PR #22 reviewed.
- Known defects: Missing Supabase integration, failing CI, no automated tests.

## Client/user feedback

The client emphasized a simple assessment experience, reliable authentication, and accurate recommendations. These remain priorities for the next sprint.

## Velocity

- Planned story points: 26
- Completed story points: 18
- Previous velocity: N/A
- Interpretation: Approximately 69% of planned work was completed.

## Lessons learned

Continue using GitHub workflows and modular architecture. Improve task estimation, configure external services earlier, and implement testing from the beginning.