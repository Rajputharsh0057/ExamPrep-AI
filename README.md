# ExamPrep AI

> A full-stack competitive examination preparation platform built with **Next.js App Router, React, TypeScript, Tailwind CSS, SQLite (`node:sqlite` + FTS5)**, and **Google Gemini API**. Features real session authentication, **914 verified official PYQs** (GATE CSE 2021–2025, NDA & NA (I) 2026, JEE Main 2026 Session 2), multi-exam sample practice bank, timed CBT mock tests, IRT adaptive engine, Exam DNA analytics, Concept Dependency DAG, SM-2 spaced repetition, Admin Studio (JSON/CSV import & audit), and a Markdown/KaTeX AI Tutor.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite%20%2B%20FTS5-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![Gemini API](https://img.shields.io/badge/Gemini_API-%40google%2Fgenai-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)

- **Live Demo:** https://examprep-ai-7pgh.onrender.com
- **GitHub Repository:** https://github.com/Rajputharsh0057/ExamPrep-AI

> **Transparency Note:** Every question count, feature, and database statement in this README matches the live repository and frozen SQLite database (`1,103` total questions). Expanded practice questions are strictly labeled **Sample Practice (`sample_unverified`)** — only questions checked against official **IIT GATE, UPSC NDA, and NTA JEE Main** PDFs and final answer keys are labeled **Verified Official PYQ (`verified_official`)**.

---

## Key Features

### Public Landing & Real Authentication
- Public landing page (`/`) displaying **all 9 supported exams with live database question counts**, prominent **Login** and **Register** navigation buttons, authenticity guarantee, and footer.
- Secure **email/password authentication** (`scrypt` salted password hashing via `crypto`, opaque random session tokens stored hashed in SQLite `sessions` table, `HttpOnly` + `SameSite` cookies).
- Login & Registration UI with **password visibility toggle**, confirm-password validation, inline errors, duplicate-email `409` handling, automatic redirect to `/dashboard`, and protected private routes.
- Role-based access control (**`student`** vs **`admin`**) enforced on every server API route and UI view.

### Exam Library, Official PYQs & Multi-Facet Search (`/pyq`, `/exams`)
- Covers **9 competitive exams**: `GATE CS`, `JEE Main`, `NEET UG`, `NDA`, `CDS`, `UPSC Prelims`, `SSC CGL`, `IBPS PO`, and `RRB NTPC`.
- Supports **MCQ**, **MSQ** (Multiple Select — exact set scoring), and **Numerical (NAT)** question types.
- **SQLite FTS5 full-text search** indexing question stem, explanation, pattern tag, tags, concept name, topic name, subject name, exam name, year, shift, and source note — kept synchronized by 7 triggers.
- **Advanced filter panel** with URL query-parameter sync (no full-page reloads), pagination, and responsive mobile toggle:
  - Exam quick-filter chips with **live DB counts**
  - Subject, Topic, Difficulty (`easy` / `medium` / `hard`), Question Type (`mcq` / `msq` / `numerical`)
  - Year, Shift, Source Type (`pyq` / `sample` / `practice`), Verification Status
  - Bookmarked, Attempted / Unattempted / Correct / Wrong
  - **Sort:** Latest, Oldest, Year (Newest/Oldest), Difficulty (Easy→Hard / Hard→Easy)
- Inline official PDF viewer (`exam_papers`) and official authority archive directory (`official_pyq_sources`).

### CBT Mock Test Engine (`/mock-tests`)
- Realistic exam interface with countdown timer, question palette, mark-for-review, next/previous navigation, tab-switch counter, answer autosave, refresh recovery, and automatic submission when time ends.
- Server-side scoring with negative marking (MCQ), exact-set validation (MSQ), numerical tolerance checking, subject-wise breakdown, and honest percentile display (never fakes 100th percentile when comparison data is insufficient).

### Intelligence & Study Productivity Suite
- **Exam DNA (`/exam-dna`):** Real DB-derived strengths, weaknesses, and accuracy breakdown per subject/topic.
- **Concept Dependency Map (`/concept-map`):** Directed Acyclic Graph (DAG) of prerequisite concepts with DFS cycle prevention and mastery overlay.
- **Adaptive Practice (`/adaptive`):** IRT-style ability estimation (`theta`) selecting matched-difficulty questions.
- **Smart Revision (`/revision`):** SM-2 spaced repetition scheduling for missed questions and weak concepts.
- **AI Tutor & Mistake Explainer (`/tutor`):** Server-side **Google Gemini API** integration (`@google/genai`) with persistent threads, sanitized **Markdown + KaTeX** LaTeX rendering (`react-markdown`, `remark-math`, `rehype-katex`, `rehype-sanitize`), and graceful setup message when `GEMINI_API_KEY` is absent (never fabricates fake AI responses).
- **Dashboard & Analytics (`/dashboard`, `/analytics`):** Real metrics aggregated from SQLite (`recharts` visualizations).
- **Personal Tools:** Bookmarks (`/bookmarks`), Personal Notes (`/notes`), Study Timer (`/study-timer`), Notifications, Settings (`/settings`).

### Admin Studio (`/admin`)
- Strictly restricted to `role = 'admin'` on both server and client.
- **Data Quality Audit:** Live per-exam counts, duplicate stem detector, incomplete explanation detector, and missing-source detector.
- **Full Question CRUD:** Add & Edit modal with cascading Exam → Subject → Topic → Concept dropdowns, Delete with confirmation modal.
- **Scalable Bulk Import:** Supports **both JSON and RFC-4180 CSV** file upload/paste with downloadable CSV template, Zod validation, and idempotent `ON CONFLICT(external_key) DO NOTHING` deduplication.
- **Exams, Official PDFs, Concept DAG & Users:** Upload validated `%PDF-` papers (up to 15 MB), manage prerequisite edges (with cycle check), and manage user roles.

---

## Screenshots

> Add real screenshots captured from your running app into a `docs/screenshots/` folder and replace the placeholders below.

| Screen | Placeholder |
|---|---|
| Landing Page (`/`) | `docs/screenshots/01-landing-page.png` *(not yet captured)* |
| Question Bank & Advanced Filters (`/pyq`) | `docs/screenshots/02-question-bank.png` *(not yet captured)* |
| CBT Mock Test Interface (`/mock-tests/[id]`) | `docs/screenshots/03-mock-test.png` *(not yet captured)* |
| AI Tutor with LaTeX Rendering (`/tutor`) | `docs/screenshots/04-ai-tutor.png` *(not yet captured)* |
| Admin Studio & CSV/JSON Import (`/admin`) | `docs/screenshots/05-admin-studio.png` *(not yet captured)* |

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js `15` (App Router, `standalone` output), React `19`, TypeScript `5` |
| **Styling & UI** | Tailwind CSS `4`, `lucide-react`, `recharts` |
| **Validation** | `zod` (request body & JSON/CSV import validation) |
| **Active Runtime Database** | **SQLite** via Node.js built-in `node:sqlite` (`DatabaseSync`), WAL mode, Foreign Keys, FTS5 |
| **Optional Migration Target** | PostgreSQL schema & migration scripts prepared (`pg` installed; **not active at runtime**) |
| **AI Integration** | Google Gemini API via `@google/genai` (server-side only) |
| **Math & Markdown** | `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-sanitize`, `katex` |
| **Testing** | Node.js built-in test runner (`node --import tsx --test`) |
| **Container / Hosting** | Docker + Render (`render.yaml` Blueprint) |

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Browser Client (React 19 / Next.js UI)"]
    Pages["App Router Pages\n(/, /login, /pyq, /mock-tests, /tutor, /admin)"]
    API["Next.js Route Handlers\n(/api/* + Zod validation + Session RBAC)"]
    Lib["Domain Layer (src/lib/*)\nauth, db, search, csv, gemini, scoring, sm2, irt"]
    SQLite[("SQLite (node:sqlite)\nWAL + FK + FTS5 Triggers\n./data/examprep.db")]
    Papers[("PDF Storage\n./data/papers/")]
    Gemini["Google Gemini API\n(Server-side only)"]

    Browser --> Pages
    Browser -->|"fetch + HttpOnly Cookie"| API
    Pages -->|"Server Components"| Lib
    API --> Lib
    Lib -->|"Prepared Statements & Transactions"| SQLite
    Lib --> Papers
    Lib -->|"GEMINI_API_KEY (never sent to client)"| Gemini
```

### How Requests Flow End-to-End
1. **Frontend** (`src/app/(app)/*`, `src/components/*`) renders responsive Tailwind layouts and calls `/api/*` endpoints with session cookies automatically included.
2. **API Routes** (`src/app/api/*`) validate authentication (`requireUser()` / `requireAdmin()`), parse inputs with `zod`, check ownership (`user_id` scoping), and enforce safe HTTP statuses (`400`, `401`, `403`, `404`, `409`, `502`).
3. **Domain Libraries** (`src/lib/*`) execute scoring, FTS5 search (`searchQuestions`), RFC-4180 CSV parsing (`parseCsvRows`), IRT/SM-2 updates, cycle detection, and Markdown/math sanitization.
4. **Database** (`src/lib/db.ts`) manages a singleton `DatabaseSync` handle to SQLite with WAL mode, foreign keys, `withTransaction()`, and trigger-maintained FTS5 search.
5. **Gemini API** (`src/lib/gemini.ts` & AI routes) reads `GEMINI_API_KEY` exclusively on the server and stores conversation history in `tutor_threads` / `tutor_messages`.

---

## Database Explanation: SQLite (Active) vs PostgreSQL (Optional Prep)

> See [DATABASE_REALITY_REPORT.md](./DATABASE_REALITY_REPORT.md) for the complete technical audit.

- **What runs in development and production right now?**
  **SQLite (`node:sqlite`)** at `./data/examprep.db` locally (or `/app/data/examprep.db` via `DATABASE_PATH`).
  - Contains **25 relational tables + 1 FTS5 virtual table** (`questions_fts`).
  - Zero external DB server needed for local setup or single-instance persistent-disk deployment.
  - **Important Render note:** On Render's Free tier (no persistent disk), container storage is ephemeral across restarts/redeploys. `render.yaml` configures `plan: starter` with a 1 GB persistent disk at `/app/data` to keep user accounts, attempts, notes, bookmarks, and PDFs durable.
- **Why do PostgreSQL files exist in the repo?**
  `db/schema.postgres.sql`, `scripts/pg-init.mjs`, and `scripts/migrate-sqlite-to-pg.mjs` (plus the `pg` package) are **optional future migration tooling** for moving to a managed PostgreSQL database (e.g., Neon Free). The running Next.js API routes do **not** connect to PostgreSQL yet.

---

## Authentication & Security

- Passwords hashed with Node `crypto.scrypt` and per-user random salt (timing-safe comparison).
- Session tokens generated with `crypto.randomBytes`, stored **hashed (SHA-256)** in `sessions.token_hash`, and sent via `HttpOnly` + `SameSite=Lax` cookies (`Secure` enforced in HTTPS production via `COOKIE_SECURE`).
- Every private endpoint verifies session identity and scopes queries by `user_id`.
- Every `/api/admin/*` route checks `requireAdmin()` server-side (`403 Forbidden` for students).
- All SQL queries use parameterized prepared statements (verified against SQL injection in `tests/search.test.ts`).
- AI Tutor HTML/Markdown output passes through `rehype-sanitize` to prevent XSS.
- `GEMINI_API_KEY` is read solely on the server (`src/lib/env.ts`) and never exposed to client bundles.

---

## Question Bank & Verification Methodology

Generated directly from the live SQLite database (see [QUESTION_BANK_REPORT.md](./QUESTION_BANK_REPORT.md)):

| Exam | Total | Verified Official PYQ | Sample / Archived | AI Practice |
|---|---:|---:|---:|---:|
| **GATE CS** | **411** | **392** | 19 | 0 |
| **JEE Main** | **302** | **256** | 46 *(archived)* | 0 |
| **NDA** | **284** | **266** | 18 *(archived)* | 0 |
| **NEET UG** | **20** | 0 | 20 | 0 |
| **CDS** | **18** | 0 | 18 | 0 |
| **UPSC Prelims** | **18** | 0 | 18 | 0 |
| **SSC CGL** | **18** | 0 | 18 | 0 |
| **IBPS PO** | **16** | 0 | 16 | 0 |
| **RRB NTPC** | **16** | 0 | 16 | 0 |
| **Total** | **1,103** | **914** | **189** | **0** |

- **Integrity:** `1,103/1,103` FTS5 rows synced · `0` duplicate `(stem, options)` pairs · `0` missing explanations · `0` verified PYQs missing `source_url` · `0` AI-generated questions.
- **Question Types:** `801` MCQ · `116` MSQ · `186` Numerical.
- **Difficulty Mix:** `670` Easy · `372` Medium · `61` Hard.
- **Verification Standard:**
  - `verified_official` (**914**):
    - **GATE CSE 2021–2025 (`392`):** 7 official IIT Guwahati QP PDFs + matching official answer keys (`45` diagram-dependent and `3` alternate/disputed-key items excluded in [PYQ_PENDING_DIAGRAM_REVIEW.md](./PYQ_PENDING_DIAGRAM_REVIEW.md)).
    - **NDA & NA (I) 2026 (`266`):** `146` GAT + `120` Mathematics from official UPSC QP PDFs + matching official final answer keys ([NG-1 Report](./NON_GATE_PYQ_BATCH_NG1_VERIFICATION_REPORT.md), [NG-2 Report](./NON_GATE_PYQ_BATCH_NG2_VERIFICATION_REPORT.md)).
    - **JEE Main 2026 Session 2 (`256`):** 4 official NTA April shifts (`2 Apr S1`: `68`, `2 Apr S2`: `64`, `4 Apr S1`: `62`, `4 Apr S2`: `62`) matched by Question ID against the official NTA Final Answer Key (`43` diagram/graph/structure items and `1` NTA-dropped item `QID 695278261` excluded; [NG-3 Report](./NON_GATE_PYQ_BATCH_NG3_VERIFICATION_REPORT.md), [NG-4 Report](./NON_GATE_PYQ_BATCH_NG4_VERIFICATION_REPORT.md)).
  - `sample_unverified` (**189**): Original syllabus-aligned practice questions explicitly labeled **Sample Question** (`64` archived with `year=NULL` for NDA & JEE Main so they never appear in the Official PYQ Bank default filter).
  - **Known Gaps:** GATE CSE 2015–2018 official IIT Guwahati archive returns HTTP `404`; NEET UG, CDS, and UPSC Prelims have not yet been extracted; SSC CGL, IBPS PO, and RRB NTPC do not maintain permanent public official PDF archives (candidate login windows only).

---

## API Architecture

| Group | Endpoints |
|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Exams & Sources** | `GET /api/exams`, `GET /api/exams/[slug]`, `GET /api/concepts`, `GET /api/pyq-sources`, `GET/POST /api/papers`, `GET/DELETE /api/papers/[id]` |
| **Questions & Search** | `GET /api/questions` (FTS5 + multi-facet filters + sort + pagination), `GET /api/questions/[id]`, `POST /api/questions/[id]/attempt`, `POST/DELETE /api/questions/[id]/bookmark` |
| **Mock Tests** | `GET/POST /api/tests`, `GET /api/tests/[id]`, `POST /api/tests/[id]/answer`, `POST /api/tests/[id]/submit`, `GET /api/tests/[id]/results` |
| **Intelligence & AI** | `GET /api/analytics`, `GET /api/exam-dna`, `GET /api/concept-map`, `GET /api/adaptive/next`, `POST /api/adaptive/answer`, `GET /api/adaptive/state`, `GET /api/revision`, `POST /api/revision/[id]/review`, `POST /api/ai/explain-mistake`, `GET /api/tutor/status`, `GET/POST /api/tutor/threads`, `GET/DELETE /api/tutor/threads/[id]`, `POST /api/tutor/threads/[id]/messages` |
| **Personal** | `GET /api/bookmarks`, `GET/POST /api/notes`, `GET/PATCH/DELETE /api/notes/[id]`, `GET/POST /api/notifications`, `GET/POST /api/study-time` |
| **Admin (`role=admin`)** | `GET /api/admin/overview`, `GET/POST /api/admin/questions`, `GET/PATCH/DELETE /api/admin/questions/[id]`, `POST /api/admin/questions/import` (JSON & CSV), `GET /api/admin/questions/audit`, `POST /api/admin/exams`, `POST /api/admin/concepts/edges`, `DELETE /api/admin/concepts/edges/[id]`, `GET /api/admin/users`, `PATCH /api/admin/users/[id]` |
| **Health** | `GET /api/health` |

---

## Project Folder Structure

```text
examprep-ai/
├── db/
│   ├── schema.sql                  # Active SQLite schema (25 tables + FTS5 + triggers)
│   ├── schema.postgres.sql         # Optional future PostgreSQL schema
│   ├── pyq-batches/                # Verified official GATE CSE (392), NDA (266) & JEE Main (256) JSON batches
│   └── sample-banks/               # Expanded sample practice bank JSON (v2)
├── prisma/
│   └── schema.prisma               # Reference relational schema
├── scripts/
│   ├── init-db.mjs                 # Idempotent SQLite schema initialization
│   ├── seed.mjs                    # Core exams, taxonomy, starter sample questions
│   ├── seed-extra-exams.mjs        # Additional exam tracks & concepts
│   ├── seed-pyq-batches.mjs        # Idempotent verified GATE PYQ importer
│   ├── seed-sample-expansion.mjs   # Idempotent +133 sample bank importer
│   ├── seed-non-gate-batches.mjs   # Idempotent verified NDA & JEE Main PYQ importer (locks GATE CSE)
│   ├── render-start.mjs            # Production Docker entrypoint (init → seed → server.js)
│   ├── backup-db.mjs               # Backup + restore integrity verification
│   ├── db-integrity-check.mjs      # Foreign key, FTS5, and count verifier
│   ├── rebuild-fts.mjs             # FTS5 metadata index rebuild tool
│   ├── generate-bank-report.mjs    # Regenerates QUESTION_BANK_REPORT.md from SQLite
│   ├── promote-admin.mjs           # CLI helper to promote a user to admin
│   ├── smoke-test.mjs              # Live HTTP smoke test script
│   ├── pg-init.mjs                 # Optional Postgres schema initializer
│   └── migrate-sqlite-to-pg.mjs    # Optional SQLite → Postgres migrator
├── src/
│   ├── app/
│   │   ├── page.tsx                # Public landing page (live counts, Login/Register, footer)
│   │   ├── (auth)/                 # /login and /register
│   │   ├── (app)/                  # Authenticated dashboard, /pyq, /mock-tests, /tutor, /admin, etc.
│   │   └── api/                    # RESTful Next.js Route Handlers
│   ├── components/                 # Reusable UI, AuthForm, AppShell, AdminQuestionsTab, SourceBadge
│   └── lib/                        # db, env, auth, search, csv, gemini, scoring, validation, sm2, irt
├── tests/
│   ├── algorithms.test.ts          # MCQ/MSQ/NAT scoring, IRT, SM-2, DAG cycle checks
│   ├── markdown-math.test.ts       # Markdown + KaTeX rendering & XSS sanitization
│   ├── search.test.ts              # FTS5 metadata search, filters, SQLi resistance
│   ├── security-and-flows.test.ts  # Auth, RBAC, isolation, verified PYQ invariants
│   └── upgrade-v2.test.ts          # CSV parser, sort modes, attempted filter, expanded bank
├── Dockerfile
├── docker-compose.yml
├── render.yaml
└── .env.example
```

---

## Installation & Local Development

### Prerequisites
- **Node.js `>= 22.13.0`** (required for built-in `node:sqlite`)
- **npm**

### 1. Clone & Install
```bash
git clone https://github.com/Rajputharsh0057/ExamPrep-AI.git
cd ExamPrep-AI
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` (never commit `.env.local`):

```env
DATABASE_PATH=./data/examprep.db
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
APP_ORIGIN=http://localhost:3000
COOKIE_SECURE=
```

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_PATH` | Optional (default `./data/examprep.db`) | Path to SQLite database file |
| `GEMINI_API_KEY` | Required for AI Tutor | Server-only Google Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | Optional (default `gemini-3.5-flash-lite`) | Gemini model name |
| `APP_ORIGIN` | Recommended in production | Canonical URL for CSRF/origin checks |
| `COOKIE_SECURE` | Optional (`true` in HTTPS prod) | Set `false` only for local HTTP production builds |
| `DATABASE_URL` | Optional (unused at runtime) | Only for optional PostgreSQL prep scripts (`pg:*`) |

### 3. Initialize & Seed Database
```bash
npm run db:init
npm run db:seed
node scripts/seed-extra-exams.mjs
node scripts/seed-pyq-batches.mjs
node scripts/seed-sample-expansion.mjs
node scripts/seed-non-gate-batches.mjs
npm run db:check
```

### 4. Promote an Admin Account (Optional)
Register a normal account via `/register`, then run:
```bash
npm run admin:promote -- your@email.com
```

### 5. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Available npm Scripts (Exact `package.json` Commands)

```bash
npm run dev            # Start Next.js dev server (Turbopack)
npm run build          # Production build (standalone output)
npm run start          # Start production Next.js server
npm run typecheck      # TypeScript check (tsc --noEmit)
npm test               # Run all automated tests (node --import tsx --test tests/*.test.ts)
npm run smoke          # Run live HTTP smoke test against running server
npm run db:init        # Initialize SQLite schema
npm run db:seed        # Seed starter exams, syllabus, and sample questions
npm run db:backup      # Backup SQLite DB and verify restore integrity
npm run db:check       # Run foreign-key, FTS5, and count integrity checks
npm run admin:promote  # Promote an existing registered user to admin
npm run pg:init        # Optional: initialize PostgreSQL schema (requires DATABASE_URL)
npm run pg:dry-run     # Optional: dry-run SQLite → PostgreSQL migration
npm run pg:migrate     # Optional: run SQLite → PostgreSQL migration
```

---

## Deployment Instructions (Render + Docker)

1. Push your verified branch to GitHub.
2. In Render, create a Blueprint / Web Service from `render.yaml` (`runtime: docker`, `healthCheckPath: /api/health`).
3. **For persistent user data:** Use `plan: starter` (or any plan supporting disks) with a persistent disk mounted at **`/app/data`** and `DATABASE_PATH=/app/data/examprep.db`. Keep instance count at **1** (SQLite is single-node).
4. Set secret environment variables in the Render Dashboard (never commit them):
   - `GEMINI_API_KEY`
   - `APP_ORIGIN` (e.g., `https://examprep-ai-7pgh.onrender.com`)
5. On every startup, `scripts/render-start.mjs` safely runs schema init + idempotent seeding (`seed`, `seed-extra-exams`, `seed-pyq-batches`, `seed-sample-expansion`, `seed-non-gate-batches`) + FTS5 health check before launching `server.js`.

---

## Future Improvements

- Migrate runtime queries from `node:sqlite` to async **PostgreSQL (Neon)** for serverless/multi-instance durability on free-tier hosting.
- Optionally add verified official PYQs for remaining exams (`UPSC Prelims`, `CDS`, `NEET UG`, and earlier `JEE Main`/`NDA` years) when requested.
- Extract **GATE CSE 2019–2020** papers and review the **45** excluded diagram-dependent GATE 2021–2025 questions (and `43` JEE Main April 2026 diagram items) with SVG/image rendering.
- Add automated Playwright visual regression tests and capture real screenshots for `docs/screenshots/`.
- Add Redis/in-memory rate limiting across auth and AI endpoints.

---

## Learning Outcomes

Building **ExamPrep AI** demonstrates end-to-end engineering skills across:
- Full-stack **Next.js 15 App Router** architecture with clean separation of UI, API routes, and domain libraries.
- Designing a normalized **25-table relational database** with foreign keys, WAL concurrency, atomic transactions, and **FTS5 full-text search triggers**.
- Implementing secure session authentication (`scrypt`, SHA-256 token hashing, `HttpOnly` cookies, RBAC, XSS/SQLi defense).
- Building real algorithmic features: **CBT negative-marking & MSQ set scoring**, **IRT adaptive testing**, **SM-2 spaced repetition**, and **DAG prerequisite cycle detection**.
- Safe **LLM integration** with Google Gemini, server-side secret isolation, and sanitized **Markdown + KaTeX** rendering.
- Building idempotent **data import pipelines (JSON & CSV)** with strict authenticity/provenance verification.

---

## Additional Documentation

- [NON_GATE_PYQ_BATCH_NG1_VERIFICATION_REPORT.md](./NON_GATE_PYQ_BATCH_NG1_VERIFICATION_REPORT.md) · [NG-2](./NON_GATE_PYQ_BATCH_NG2_VERIFICATION_REPORT.md) · [NG-3](./NON_GATE_PYQ_BATCH_NG3_VERIFICATION_REPORT.md) · [NG-4](./NON_GATE_PYQ_BATCH_NG4_VERIFICATION_REPORT.md) — Verified NDA & JEE Main 2026 batch reports
- [DATABASE_REALITY_REPORT.md](./DATABASE_REALITY_REPORT.md) — Honest SQLite vs PostgreSQL audit
- [QUESTION_BANK_REPORT.md](./QUESTION_BANK_REPORT.md) — Live per-exam & per-subject counts
- [PYQ_IMPORT_GUIDE.md](./PYQ_IMPORT_GUIDE.md) — Schema & official PYQ import instructions
- [PYQ_PENDING_DIAGRAM_REVIEW.md](./PYQ_PENDING_DIAGRAM_REVIEW.md) — Excluded diagram-dependent PYQs
- [OFFICIAL_PYQ_SOURCE_INVENTORY.md](./OFFICIAL_PYQ_SOURCE_INVENTORY.md) — Verified official archive links
- [RENDER_DEPLOYMENT.md](./RENDER_DEPLOYMENT.md) — Detailed Render deployment walkthrough
- [ARCHITECTURE.md](./ARCHITECTURE.md) · [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md) · [BACKEND_GUIDE.md](./BACKEND_GUIDE.md) · [DATABASE_GUIDE.md](./DATABASE_GUIDE.md) · [API_GUIDE.md](./API_GUIDE.md) · [ALGORITHMS_GUIDE.md](./ALGORITHMS_GUIDE.md) · [INTERVIEW_PREPARATION.md](./INTERVIEW_PREPARATION.md)

---

## Author

**Harsh Rajput**
- GitHub: [@Rajputharsh0057](https://github.com/Rajputharsh0057)
- Repository: [Rajputharsh0057/ExamPrep-AI](https://github.com/Rajputharsh0057/ExamPrep-AI)
