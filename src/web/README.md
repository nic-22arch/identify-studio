# Identify Studio Engine — Web Dashboard

React (Vite + TypeScript) web client for roles the mobile app doesn't serve —
the **mentor** dashboard (managed students, sessions, quiz grading) and the
**admin** dashboard (users, sessions, program modules/lessons, skills,
quizzes, assessment questions), per `docs/03-architecture.md`'s original
client split (mentor/admin on web, student/parent on the Expo mobile app).
Parent still has no web client. Talks to the same FastAPI backend as
`src/mobile/` (`src/backend/`) — no new endpoints were added for this.

The dashboard shown depends on the logged-in account's role (`mentor` or
`admin`); any other role is rejected at login.

## Run locally

```bash
cd src/web
npm install
cp .env.example .env   # point VITE_API_URL at your backend if not localhost:8000
npm run dev
```

Requires the backend running (`make run` from repo root) with a mentor or
admin account to log in as (both are created by an existing admin via
`POST /admin/users`, not self-registration — see ADR-007).

## Deploying

This app has never been deployed — the repo's only Vercel projects are
`identifyhub` (the `src/mobile` web export, root `vercel.json`) and `backend`
(`src/backend`). To deploy this dashboard:

1. Create a new Vercel project with **Root Directory** set to `src/web`
   (`vercel.json` here already sets the build command/output/SPA rewrite).
2. Set the project's `VITE_API_URL` env var to the deployed backend's API
   base (e.g. `https://backend-<team>.vercel.app/api/v1`).
3. Add the new dashboard domain to the **backend** project's `CORS_ORIGINS`
   env var (JSON array, e.g. `["https://<this-project>.vercel.app"]`) —
   `Settings.cors_origins` in `src/backend/app/config.py` only allows
   localhost by default, so requests will be blocked by CORS until this is
   set, and the backend project needs a redeploy for it to take effect.

## Known limitation

There's no `GET /admin/sessions` endpoint to list existing sessions, so the
admin Sessions page can schedule new ones but can only edit/cancel an
existing one by pasting its id.

## Scripts

- `npm run dev` — dev server (default port 5173, already in the backend's CORS allowlist)
- `npm run build` — type-check (`tsc -b`) + production build
- `npm run lint` — oxlint
