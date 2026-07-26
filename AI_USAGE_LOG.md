# AI Usage Log

Every AI-assisted contribution must be logged here.

| Date | Student | Tool used | Prompt/task summary | Output used? | Verification performed | Related issue/PR |
|------|---------|-----------|---------------------|--------------|------------------------|------------------|
2026/06/26| Dogbe Noran Elorm  |  Gemini  | Used to summarize the file to make it consice| Yes| I read through it to correct some mistakes 
2026/07/03| Richmond Kweku Korsah  |  Claude AI  | Used to explain how and what files to be pushed to github| Yes | I made sure no malicious commands were given | [Issue #6](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/6) |
2026/07/03| Dogbe Nicole Eyram  |  Gemini  | Used to explain what specifically I am to submit | Yes | I made sure no personal information was leaked and all responses were carefully reviewed | [Issue #20](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/20) |
2026/07/21 | Richmond Kweku Korsah |  Claude AI  | Used to explain how the project structure is to look like | Yes | I rejected the code claude game as the initial boilerplate for it was too generic | [Issue #22](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/22) |
 2026/07/26 | Richmond Kweku Korsah | Claude Code | Used to stabilize backend CI (fake Supabase client + real tests replacing the placeholder smoke test), fix two auth defects (unscoped logout, CORS wildcard+credentials), fill in the empty architecture doc, and scaffold the IDENTIFY Assessment domain (models, scoring service, endpoints) per FR-002/003/004 | Yes | I ran `make lint`/`make test` locally(12/12 passing), started the server with `make run` and manually hit the health and assessment endpoints, and reviewed every generated file before committing | [PR #32](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/pull/32#issue-4982430602), [Issue #28](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/28), [Issue #29](https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/issues/29) |


## Rules

1. Do not paste confidential client data into AI tools unless the client and lecturer have explicitly permitted it.
2. Do not submit AI-generated code, diagrams, or text that you cannot explain.
3. Do not use AI to fabricate interviews, requirements, tests, commit history, or client feedback.
4. AI may support learning, brainstorming, debugging, and refactoring, but the team remains fully responsible for correctness, security, privacy, and maintainability.
