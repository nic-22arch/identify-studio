# AI Disclosure

AI was used for this assignment.

Tool: Claude Code (Anthropic).

What it helped with:

- This IA10 submission: drafting `FINAL_DEFENCE.md` from my real team-repo history. It read my merged PRs, commits, issues, tests and architecture docs in the Cache Crew repository and organised them against the template sections and the rubric.
- The contribution being defended (the backend API in the Cache Crew team project): scaffolding FastAPI endpoint, service and Pydantic-model code against the requirements, building out the pytest suite and the in-memory fake Supabase client, tracing defects (including the Critical email-verification hole in issue #73 and an earlier row-level-security gap), and drafting supporting docs.

What I changed and kept control of: I chose which contribution to defend and how to frame it. For the code, I read every diff before staging, wrote and reviewed the tests myself, corrected or rejected generated code that was too generic or wrong, and recorded four real defects for follow-up instead of letting behaviour change inside a test PR. I ran all the commits, pushes, tags and PR merges.

How I verified the final work: for each backend change I ran `make lint` and `make test` (343/343 passing at the `v1.2-release` tag), and for security-sensitive changes I ran live verification scripts against the linked Supabase project across all four roles. When AI could not check something, such as the Supabase "Confirm email" dashboard setting that the PR #89 fix depends on, I said so in the pull request instead of treating the issue as fully closed. Every AI-assisted contribution is recorded in the team's `AI_USAGE_LOG.md` with dates, tasks, verification performed, and linked PRs and issues.
