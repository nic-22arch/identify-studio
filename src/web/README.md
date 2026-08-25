# Identify Studio Engine — Web Dashboard

React (Vite + TypeScript) web client for roles the mobile app doesn't serve —
currently just the **mentor** dashboard (managed students, sessions, quiz
grading), per `docs/03-architecture.md`'s original client split (mentor/admin
on web, student/parent on the Expo mobile app). Talks to the same FastAPI
backend as `src/mobile/` (`src/backend/`) — no new endpoints were added for
this.

## Run locally

```bash
cd src/web
npm install
cp .env.example .env   # point VITE_API_URL at your backend if not localhost:8000
npm run dev
```

Requires the backend running (`make run` from repo root) with a mentor
account to log in as (mentor accounts are created by an admin via
`POST /admin/users`, not self-registration — see ADR-007).

## Scripts

- `npm run dev` — dev server (default port 5173, already in the backend's CORS allowlist)
- `npm run build` — type-check (`tsc -b`) + production build
- `npm run lint` — oxlint
