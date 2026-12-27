# Development Log — ExamPrep AI

Har phase mein kya inspect kiya, kya build hua, kya fix hua, aur kya honestly pending hai (external credentials):

## Phase 1 — Initial Foundation (v1.0.0)
- Built Next.js 15 + React 19 + TypeScript + Tailwind CSS v4 full-stack project in `C:\Users\User\.gemini\antigravity\scratch\examprep-ai`.
- Implemented real relational ACID database (`node:sqlite`, WAL, foreign keys, FTS5 full-text search) + Postgres migration SQL (`db/schema.postgres.sql`).
- Built `scrypt` + opaque SHA-256 cookie auth, CSRF Origin checks, Zod validation, rate limiter.
- Delivered initial modules: Exam Library (3 exams, 40 questions), PYQ FTS5 Bank, Mock Test Engine & Results, Exam DNA, Concept Dependency DAG (Kahn + DFS), 1PL Rasch IRT Adaptive Engine, SM-2 Smart Revision, Gemini AI Tutor (`503` without key), Analytics, Admin Studio, Dockerfile, docker-compose, render.yaml.
- Verified: 13/13 unit tests, 0 TypeScript errors, clean `next build`, 12/12 live HTTP smoke checks.

## Phase 2 — Major Expansion & Full Requirement Alignment (v1.1.0)
- **Inspected existing project**: Identified missing exams (NDA, CDS, UPSC, SSC, Banking, Railway), missing honest `sample` vs `pyq` labeling, missing PDF viewer, missing dedicated Practice Zone, Bookmarks, Notes, Notifications, Study-Time Tracker, AI Mistake Explainer, Exam Readiness Score, Dark Mode, Admin Users management, Prisma schema, and 7 Hinglish learning guides.
- **Schema v1.1.0 (`db/schema.sql`, `db/schema.postgres.sql`, `prisma/schema.prisma`)**:
  - Updated `questions.source_type` constraint to allow `'sample' | 'pyq' | 'practice'` (default `'sample'`).
  - Added tables: `user_notes`, `notifications`, `study_sessions`, `exam_papers`.
  - Created `.env.local` from `.env.example` (leaving external keys blank honestly).
- **Seeded All 9 Competitive Exams** (`scripts/seed.mjs` + `scripts/seed-extra-exams.mjs`):
  - `JEE Main`, `GATE CS`, `NEET UG`, `NDA`, `CDS`, `UPSC Prelims`, `SSC CGL`, `IBPS PO`, `RRB NTPC`
  - **56 starter questions** — 100% explicitly marked `source_type = 'sample'` with `Sample Question` badge (never presented as fabricated official PYQs!).
- **New Backend APIs**:
  - `/api/notes` & `/api/notes/[id]`
  - `/api/bookmarks`
  - `/api/notifications`
  - `/api/study-time`
  - `/api/ai/explain-mistake` (live Gemini API, honest `503` when key missing)
  - `/api/papers` & `/api/papers/[id]` (real `%PDF-` validated upload, inline browser PDF streaming & download)
  - `/api/admin/users`, `/api/admin/users/[id]` (with self-demote protection), `/api/admin/questions/[id]`
  - Upgraded `/api/analytics` with weighted **Exam Readiness Score (0–100)** + breakdown + `study_sessions` time.
  - Upgraded `/api/exam-dna` with **PYQ Trend Intelligence** (`yearlyTrends` + `sourceBreakdown`).
- **New UI Pages & Enhancements**:
  - `/practice` (Practice Zone)
  - `/bookmarks` (Saved Bookmarks)
  - `/notes` (Personal Notes CRUD)
  - `/study-timer` (Pomodoro Study-Time Tracker)
  - Light / Dark Mode toggle + Notifications bell dropdown in `AppShell`
  - Inline PDF Viewer modal on `/exams/[slug]`
  - `SourceBadge` (`Sample Question` vs `Official PYQ`) across Question Bank, Practice Zone, Bookmarks
  - `ExplainMistakeButton` across Practice Zone, PYQ Bank, and Mock Test Results
  - Expanded Admin Studio (`/admin`) with tabs: Questions, Exams & PDFs, Concept Edges, Users
- **Created 7 Beginner-Friendly Hinglish Learning Guides**:
  - `FRONTEND_GUIDE.md`, `BACKEND_GUIDE.md`, `DATABASE_GUIDE.md`, `API_GUIDE.md`, `ALGORITHMS_GUIDE.md`, `INTERVIEW_PREPARATION.md`, `DEVELOPMENT_LOG.md`.

## External Credentials Still Needed (Honestly Reported)
1. `GEMINI_API_KEY` — Required for live `/tutor` & **AI Mistake Explainer** responses.
2. `DATABASE_URL` (Supabase / managed PostgreSQL) — Required only if switching live runtime from local SQLite (`data/examprep.db`) to cloud PostgreSQL using `prisma/schema.prisma` / `db/schema.postgres.sql`.
