# Database Reality & Persistence Report

> This report honestly documents the **actual runtime database** used by **ExamPrep AI** based directly on the current codebase (`src/lib/db.ts`, `src/lib/env.ts`, `db/schema.sql`, `scripts/render-start.mjs`, and `render.yaml`).

---

## 1. Which database does the application currently use?

**SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`).**

- Engine features enabled on every connection in `src/lib/db.ts`:
  - `PRAGMA foreign_keys = ON;` (strict referential integrity & cascading deletes)
  - `PRAGMA journal_mode = WAL;` (concurrent reads alongside writes)
  - `PRAGMA busy_timeout = 5000;` (waits up to 5 seconds instead of throwing immediate lock errors)
  - **FTS5 full-text search** virtual table (`questions_fts`) kept in sync automatically via 7 SQLite triggers (`questions_ai`, `questions_ad`, `questions_au`, `concepts_au_fts`, `topics_au_fts`, `subjects_au_fts`, `exams_au_fts`)
  - **Atomic transactions** via `withTransaction()` (`BEGIN IMMEDIATE` → `COMMIT` / `ROLLBACK`)
- Node.js version requirement (`package.json`): **`>=22.13.0`** (where `node:sqlite` is built in).

---

## 2. Where is the database file stored?

Configured by `DATABASE_PATH` in `src/lib/env.ts`:

| Environment | Path | Notes |
|---|---|---|
| **Local development** | `./data/examprep.db` | Resolved relative to project root (`process.cwd()`). Gitignored via `.gitignore`. |
| **Production (`render.yaml`)** | `/app/data/examprep.db` | Mounted on Render persistent disk `examprep-data` (1 GB). Uploaded PDFs live alongside it in `/app/data/papers`. |

---

## 3. Which tables store users, questions, attempts, bookmarks, notes, and mock tests?

`db/schema.sql` defines **25 relational tables + 1 FTS5 virtual table** (`questions_fts`):

| Feature Area | Tables |
|---|---|
| **Schema Metadata** | `schema_meta` |
| **Users & Auth** | `users` (role: `student` \| `admin`, `scrypt` hashed passwords), `sessions` (SHA-256 `token_hash` only) |
| **Exam Taxonomy** | `exams`, `subjects`, `topics`, `concepts`, `concept_edges` (DAG prerequisites) |
| **Question Bank & Search** | `questions` (MCQ/MSQ/Numerical, `verification_status`, `source_url`, `external_key`), `questions_fts` (FTS5 index) |
| **Official Sources & PDFs** | `official_pyq_sources`, `exam_papers` |
| **Mock Tests** | `test_sessions`, `test_items` (answers, status palette, per-question time, marks) |
| **Practice & Analytics** | `question_attempts`, `concept_mastery`, `student_ability` (IRT `theta`) |
| **Smart Revision (SM-2)** | `revision_cards`, `revision_logs` |
| **Personalization** | `bookmarks`, `user_notes`, `notifications`, `study_sessions`, `study_events` |
| **AI Tutor** | `tutor_threads`, `tutor_messages` |

---

## 4. How does the application connect to the database?

- `src/lib/db.ts` exports a process-wide singleton `getDb(): DatabaseSync`, cached on `globalThis.__examprepDb` and keyed by the resolved `DATABASE_PATH`.
- Storing the instance on `globalThis` avoids opening duplicate file handles during Next.js hot reloads and keeps a single shared handle across API routes.
- On first open, `ensureSchema(db)` runs idempotently:
  1. Applies `db/schema.sql` if `schema_meta` or `user_notes` is missing.
  2. Runs non-destructive additive column migrations (`source_note`, `source_url`, `verification_status`).
  3. Upgrades `questions.question_type` to allow `'msq'` if an older DB lacks it.
  4. Seeds `official_pyq_sources` and expanded taxonomy (`INSERT OR IGNORE`).
  5. Creates composite filter indexes (`idx_questions_filter_combo`, `idx_questions_verification`, `idx_questions_type`).
  6. Rebuilds `questions_fts` only when missing metadata columns or when row counts drift.

---

## 5. How are records inserted, updated, and retrieved?

- Every query uses **parameterized prepared statements** (`db.prepare(sql).get/all/run(...)`) — user input is never interpolated into SQL strings.
- Multi-step writes (registration, mock test submission, bulk JSON/CSV question import, role changes, DAG edits) execute inside `withTransaction()` (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`).
- Startup scripts (`scripts/render-start.mjs`) use `INSERT ... ON CONFLICT(...) DO NOTHING` / `INSERT OR IGNORE` so restarts never duplicate rows or wipe existing user data.
- `questions` writes automatically fire SQLite triggers to keep `questions_fts` synchronized in real time.

---

## 6. Is the deployed Render database persistent across restarts and redeployments?

**It depends strictly on which Render plan is active in the Render Dashboard:**

- **With `render.yaml` (`plan: starter` + persistent disk `examprep-data` at `/app/data`):**
  **YES.** Because `DATABASE_PATH=/app/data/examprep.db`, both the SQLite file and uploaded PDFs survive restarts and redeployments. Note: SQLite requires a **single instance** (do not horizontally autoscale).
- **On Render Free tier (no persistent disk supported):**
  **NO — HIGH RISK.** On Render Free, the container filesystem is ephemeral. Any new accounts, bookmarks, notes, attempts, or mock test submissions created at runtime **will be lost** whenever the container sleeps, restarts, or redeploys (though the startup chain in `scripts/render-start.mjs` automatically re-seeds the 9 exams, 392 verified GATE CSE PYQs, and 189 sample practice questions).

> Verify directly in your Render Dashboard under **Settings → Disks** whether `examprep-data` is actually attached and mounted at `/app/data`.

---

## 7. Is PostgreSQL actually configured in production or is the application still using SQLite?

**The application is still using SQLite at runtime and in production.**

The repository contains **optional PostgreSQL preparation files** (`db/schema.postgres.sql`, `scripts/pg-init.mjs`, `scripts/migrate-sqlite-to-pg.mjs`, and the `pg` package in `package.json`), and a separate local-only unpushed draft branch (`pg-migration-draft`). However:

- **All Next.js API routes and `src/lib/*` modules currently import `src/lib/db.ts` (`node:sqlite`).**
- No `DATABASE_URL` connection is wired into the running web server.
- PostgreSQL is **not** active in production right now.

### Safe Path When You Want Free Persistent Postgres Later

1. Keep your current SQLite backup (`node scripts/backup-db.mjs --verify-restore`).
2. Provision a free PostgreSQL instance (e.g., Neon Free) and configure `DATABASE_URL` in your environment.
3. Run `npm run pg:init` and `npm run pg:dry-run` to validate schema + row-count mapping before running `npm run pg:migrate`.
4. Port `src/lib/db.ts` and route handlers to async `pg.Pool` queries on a feature branch and run the full test suite before switching production.
