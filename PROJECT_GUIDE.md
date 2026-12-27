# ExamPrep AI — Senior Engineer & Coding Mentor Guide

Welcome! This guide explains **why** every decision was made in ExamPrep AI, how each layer works end-to-end, how to run and verify every phase yourself, and how to extend it to production scale.

---

## Phase-by-Phase Delivery Roadmap

1. **Phase 1 — Architecture + PROJECT_GUIDE** *(this doc + `ARCHITECTURE.md`)*
2. **Phase 2 — Working Auth + Exam Library + PYQ Bank** *(real `scrypt` + DB sessions + FTS5 search + bookmarks + practice attempts + Admin CRUD/import)*
3. **Phase 3 — Mock Test Engine + Results** *(server-synced timer, CBT palette, negative marking, auto-save, percentile from real DB peer attempts)*
4. **Phase 4 — Exam DNA + Concept Dependency Map** *(SQL year×topic heatmap, ROI ranking, interactive SVG DAG with Kahn's topological sort + cycle guard)*
5. **Phase 5 — Adaptive Engine** *(1PL Rasch IRT $\theta$ estimation, Fisher information item selector, prerequisite readiness gate)*
6. **Phase 6 — Smart Revision** *(SM-2 spaced repetition queue, mistake notebook, forgetting-curve forecast)*
7. **Phase 7 — AI Tutor + Analytics** *(real `@google/genai` streaming tutor with live SQLite RAG context + real SQL analytics dashboards)*
8. **Phase 8 — Testing + Deployment** *(unit & integration tests, production build, Docker / Render / VPS / cloud Postgres guide)*

---

## Why This Stack? (Mentor Notes)

| Choice | Why we chose it | Trade-off to know |
|---|---|---|
| **Next.js App Router (TypeScript)** | Single deployable codebase with SSR, typed API routes, and zero CORS hassle between web & API. | Keep heavy CPU/background jobs out of route handlers; move to workers when scaling beyond a single node. |
| **Node 24 built-in `node:sqlite`** | Real ACID relational SQLite database with **WAL mode**, **foreign keys**, **transactions**, and **FTS5 full-text search**—zero C++ native rebuild errors on Windows/Linux. | SQLite is single-writer. For multi-instance horizontal scaling, migrate to PostgreSQL using the provided `db/schema.postgres.sql`. |
| **Opaque DB-backed sessions + `scrypt`** | Unlike stateless JWTs, DB-backed sessions can be revoked instantly on logout/compromise, and `scrypt` resists GPU brute-forcing natively with zero extra packages. | Requires 1 fast indexed DB lookup per authenticated request (microseconds in SQLite, ~1ms in Postgres). |
| **Strict Zod validation + parameterized SQL** | Stops mass-assignment, type confusion, and SQL injection before business logic runs. | Slightly more boilerplate per route—worth it every time. |
| **Real `@google/genai` with honest `503`** | Never fakes AI responses! When `GEMINI_API_KEY` is absent, the API returns `503 AI_NOT_CONFIGURED` so you always know what is real. | Requires your own free or billed Gemini API key to activate the AI Tutor chat. |

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
copy .env.example .env.local   # (on macOS/Linux: cp .env.example .env.local)

# 3. Initialize database schema & seed verified starter exam bank
npm run db:init
npm run db:seed

# 4. Run development server
npm run dev
# Open http://localhost:3000
```

### Creating an Admin Account (No Hardcoded Backdoors!)
We deliberately do **not** hardcode an admin password in source code.
1. Register your own account in the UI at `/register`.
2. Promote it from the terminal:
   ```bash
   node scripts/promote-admin.mjs your-email@example.com
   ```
3. Now `/admin` unlocks for creating exams, concepts, dependency edges, questions, and bulk JSON/CSV imports.

---

## Environment Variables (`.env.local`)

| Variable | Required? | Purpose |
|---|---|---|
| `DATABASE_PATH` | No (default `./data/examprep.db`) | File path for the SQLite database. |
| `DATABASE_URL` | Only for Postgres prod | Optional PostgreSQL connection string for cloud migration. |
| `GEMINI_API_KEY` | **Required for AI Tutor** | Google Gemini API key from Google AI Studio. Without it, AI Tutor cleanly returns `503 AI_NOT_CONFIGURED`. |
| `GEMINI_MODEL` | No (default `gemini-2.5-flash`) | Gemini model ID used by `@google/genai`. |
| `APP_ORIGIN` | Recommended in prod | Canonical origin (e.g. `https://examprep.yourdomain.com`) for strict CSRF checking. |
| `COOKIE_SECURE` | Auto in prod | Set `false` only if running `NODE_ENV=production` over plain `http://localhost`. |

---

## How to Read & Learn This Codebase

Read these files in order—each builds cleanly on the last:
1. `db/schema.sql` — Understand every entity, foreign key, index, and FTS5 virtual table.
2. `src/lib/db.ts` — Learn how WAL mode, transactions, and safe parameterized helpers work.
3. `src/lib/auth.ts` — Trace register → `scrypt` → opaque session token → `SHA-256` hash → `HttpOnly` cookie → `requireUser()`.
4. `src/lib/algorithms/dag.ts` — Study DFS cycle detection and Kahn's topological sort in ~100 lines.
5. `src/lib/algorithms/irt.ts` — See 1PL Rasch probability, Fisher information, and prerequisite readiness gating.
6. `src/lib/algorithms/sm2.ts` — Study spaced repetition scheduling and exponential forgetting curves.
7. `src/lib/algorithms/scoring.ts` — See why mock test grading **must** happen on the server against persisted question rows.
8. `src/lib/ai.ts` — See how live SQL context is assembled for RAG-grounded tutoring without hallucinating user stats.

---

## Running Tests & Quality Checks

```bash
# Unit & integration tests (Node native test runner)
npm test

# TypeScript typecheck
npm run typecheck

# Production build
npm run build

# End-to-end smoke test against a running server
node scripts/smoke-test.mjs http://localhost:3000
```

---

## About the Starter Question Bank (`scripts/seed.mjs`)
- The seed script inserts **real, factually accurate syllabus topics, prerequisite graphs, and authentic exam-style questions** across **JEE Main**, **GATE CS**, and **NEET UG** so every module (PYQ FTS5 search, Mock Test Engine, Exam DNA heatmap, Concept Dependency Map, Adaptive IRT Engine, SM-2 Smart Revision, and Analytics) works on real database rows immediately.
- There are **zero** hardcoded fake analytics charts, fake leaderboard users, or fake AI answers. All metrics reflect actual database records and your actual attempts.
- Use `/admin` → **Bulk Import** to upload your own licensed/official PYQ datasets in JSON or CSV format.

---

## Production Deployment

See `Dockerfile`, `docker-compose.yml`, and `render.yaml`.
1. **Single-node Docker (SQLite persistent volume)**:
   ```bash
   docker compose up --build -d
   ```
   Mount `/app/data` to a persistent volume so `examprep.db` survives restarts.
2. **Render (`render.yaml`)**: Push repo to GitHub, connect to Render Web Service with a persistent disk mounted at `/app/data`, set `GEMINI_API_KEY` and `APP_ORIGIN`.
3. **Managed PostgreSQL Migration (multi-instance scale)**: Run `db/schema.postgres.sql` against Supabase/Neon/RDS and swap the DB adapter in `src/lib/db.ts` to `pg.Pool`.
4. **Why not Vercel for SQLite?** Vercel serverless functions have ephemeral, read-only filesystems — use Postgres (Neon/Supabase) or Turso (libSQL) if deploying on Vercel! Use Docker/Render/Railway/Fly.io for the zero-config persistent SQLite volume.
