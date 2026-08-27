# CI Evidence or CI Improvement Plan

## CI workflow or intended workflow

`.github/workflows/ci.yml` ("DCIT208 Standard CI Gateway") runs on every push to `main`/`feature/**`/`fix/**`/`docs/**`/`test/**` and every PR into `main`: checkout, `make setup`, `make lint`, `make test`. Real, currently-passing pipeline, running since sprint 2.

## Commands that should run
- make setup: `pip install -r src/backend/requirements.txt`; `pip install ruff`; `cd src/mobile && npm install`
- make lint: `ruff check src/backend/`; `cd src/mobile && npx expo lint`
- make test: `python -m pytest src/backend/tests/` (152 tests); `cd src/mobile && npx jest --passWithNoTests`

## CI log evidence

Merging PR #43 (added assessment endpoint coverage, found F-1) into `main` triggered a successful run.
- Run: https://github.com/Dept-of-Comp-Sci-University-of-Ghana/dcit208-client-project-2026-team-engineering-repository-seg26-62-cachecrew/actions/runs/31186909789
- Branch `main`, merge commit `594027e`, result: success, completed 2026-08-07T14:18:20Z
- Locally: `make test` 152/152 passing, 99% statement coverage (`docs/05-testing.md` §1); `make lint` clean

## If CI failed

Not applicable, the run above passed. When CI does fail on this project, the practice is to fix locally first (`ruff check` / `pytest`) and confirm before re-pushing.

## If CI is not yet meaningful

CI is meaningful (real tests, real assertions) but has a specific blind spot:
- CI is green while D-1 is open: no test can catch it because the endpoint has no ownership check to test in the first place.
- The Supabase test double does not enforce database constraints (D-2), so CI passing does not guarantee the code works against the real schema.
- Mobile has no real test cases yet (D-5); `jest --passWithNoTests` just keeps the target from breaking.
