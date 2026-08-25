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

## Known limitation

There's no `GET /admin/sessions` endpoint to list existing sessions, so the
admin Sessions page can schedule new ones but can only edit/cancel an
existing one by pasting its id.

## Scripts

- `npm run dev` — dev server (default port 5173, already in the backend's CORS allowlist)
- `npm run build` — type-check (`tsc -b`) + production build
- `npm run lint` — oxlint
