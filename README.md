# ExamPrep AI

> A full-stack competitive examination preparation platform built with **Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4, SQLite (`node:sqlite` + FTS5)**, and **Google Gemini API**. Features real session authentication, **914 verified official PYQs** (`GATE CS`, `NDA`, `JEE Main`), multi-exam sample practice bank, timed CBT mock tests, IRT adaptive engine, Exam DNA analytics, Concept Dependency DAG, SM-2 spaced repetition, Admin Studio (JSON/CSV import & audit), and a Markdown/KaTeX AI Tutor.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite%20%2B%20FTS5-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![Gemini API](https://img.shields.io/badge/Gemini_API-%40google%2Fgenai-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)

- **Live Demo:** https://examprep-ai-7pgh.onrender.com
- **Repository:** https://github.com/Rajputharsh0057/ExamPrep-AI

> **Transparency Note:** Every question count, algorithm, security mechanism, and database statement in this README reflects the actual codebase and frozen SQLite database (`1,103` total questions). Only questions verified against official **IIT GATE, UPSC NDA, and NTA JEE Main** PDFs and final answer keys are marked `verified_official`; practice questions are explicitly labeled **Sample Question (`sample_unverified`)**.

---

## Table of Contents

- [Overview & Problem Statement](#overview--problem-statement)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture & Request Flow](#system-architecture--request-flow)
- [Database Architecture](#database-architecture)
- [Question Bank & Verification Methodology](#question-bank--verification-methodology)
- [Authentication & Security](#authentication--security)
- [AI Tutor & Gemini Integration](#ai-tutor--gemini-integration)
- [Adaptive Learning Engine & Algorithms](#adaptive-learning-engine--algorithms)
- [Mock Test Engine & Evaluation](#mock-test-engine--evaluation)
- [Local Setup & Environment Variables](#local-setup--environment-variables)
- [Testing Instructions](#testing-instructions)
- [Deployment Instructions](#deployment-instructions)
- [Limitations & Future Improvements](#limitations--future-improvements)
- [Additional Documentation](#additional-documentation)
- [Author](#author)

---

## Overview & Problem Statement

Competitive exam aspirants in India juggle fragmented PDFs, unverified question banks with no source attribution, generic study trackers, and AI chatbots that have zero visibility into their actual performance.

**ExamPrep AI** solves this in one cohesive, full-stack web application:
1. **Trustworthy Content Provenance:** Strictly separates **914 official, answer-key-verified PYQs** from **189 sample practice questions** (`0` AI-generated items labeled as PYQs).
2. **Real Backend & Analytics:** Every score, mastery estimate, spaced-repetition due date, and Exam DNA chart is computed from persisted SQLite records—never hardcoded placeholders.
3. **Exam-Realistic Practice:** Supports **MCQ**, **MSQ** (exact-set scoring), and **Numerical (NAT)** questions inside a timed CBT mock-test runner with autosave and refresh recovery.
4. **Grounded AI Tutoring:** Connects server-side to **Google Gemini** with live database context (weakest concepts, IRT ability `θ`, due revision cards) and safe **Markdown + KaTeX** math rendering.

---

## Key Features

| Module | Routes | What It Does |
|---|---|---|
| **Public Landing & Auth** | `/`, `/login`, `/register` | Live DB question counts across all 9 exams, visible Login/Register actions, password visibility toggle, inline validation, duplicate-email `409` handling |
| **Exam Library & PYQ Bank** | `/exams`, `/pyq` | FTS5 full-text search across stems, explanations, topics, concepts, subjects, exam names, years, shifts, and notes; multi-facet URL-synced filters, sorting, pagination, inline `%PDF-` paper viewer, and official source links |
| **Practice & Mock Tests** | `/practice`, `/mock-tests` | Topic/difficulty practice plus timed CBT mock tests with countdown timer, question palette, mark-for-review, tab-switch counter, autosave, refresh recovery, and auto-submit |
| **Adaptive & Revision** | `/adaptive`, `/revision` | 1PL Rasch IRT difficulty matching with prerequisite awareness and SM-2 spaced repetition scheduling |
| **Exam Intelligence** | `/exam-dna`, `/concept-map`, `/analytics`, `/dashboard` | Subject/topic strengths & weaknesses, interactive Concept Dependency DAG (Kahn's topological layout + cycle guard), and Recharts progress charts |
| **AI Tutor & Mistake Explainer** | `/tutor` | Persistent Gemini threads (`@google/genai`), real student-context prompting, sanitized Markdown + KaTeX equations, and clear setup fallback when `GEMINI_API_KEY` is missing |
| **Personal Workspace** | `/bookmarks`, `/notes`, `/study-timer`, `/settings` | Saved questions, per-user personal notes, study-session timer, notifications, target exam & daily goal settings |
| **Admin Studio** | `/admin` | Role-gated (`role = 'admin'`) data-quality audit, Question CRUD, RFC-4180 **CSV & JSON bulk import** (`ON CONFLICT(external_key) DO NOTHING`), official PDF upload, Concept DAG edge editor, and user role management |

---

## Screenshots

Captured from the live running Next.js application at **1440×900** resolution.

> *Privacy note:* Authenticated and admin screenshots (`02`–`05`) were captured against an isolated temporary copy of the local database using a synthetic demo account (`demo@example.com`). No real user emails, passwords, API keys, or session tokens appear in any image.

| Landing Page (`/`) | Question Bank & FTS5 Filters (`/pyq`) |
| :---: | :---: |
| ![ExamPrep AI Landing Page](docs/screenshots/01-landing-page.png) | ![Question Bank and Official PYQ Filters](docs/screenshots/02-question-bank.png) |

| CBT Mock Test Interface (`/mock-tests/[id]`) | AI Tutor (`/tutor`) |
| :---: | :---: |
| ![CBT Mock Test Engine](docs/screenshots/03-mock-test.png) | ![Gemini AI Tutor Workspace](docs/screenshots/04-ai-tutor.png) |

<p align="center">
  <strong>Admin Studio (`/admin`)</strong><br/>
  <img src="docs/screenshots/05-admin-studio.png" alt="Admin Studio Overview" width="85%" />
</p>

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Framework & Language** | Next.js `15.5` (App Router, `standalone` output), React `19.1`, TypeScript `5.8` |
| **Styling & Charts** | Tailwind CSS `4.1`, `lucide-react`, `recharts` |
| **Validation** | `zod` (API payloads & JSON/CSV bulk imports) |
| **Active Runtime Database** | **SQLite** via Node.js built-in `node:sqlite` (`DatabaseSync`), WAL mode, Foreign Keys, **FTS5** |
| **Optional Migration Prep** | PostgreSQL schema & migration scripts (`pg` installed; **not active at runtime**) |
| **AI & Rendering** | `@google/genai` (server-side only), `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-sanitize`, `katex` |
| **Testing** | Node.js built-in test runner (`node --import tsx --test`) |
| **Deployment** | Docker + Render (`render.yaml` Blueprint) |

---

## System Architecture & Request Flow

```mermaid
flowchart LR
    Browser["Browser Client\n(React 19 / Next.js UI)"]
    Pages["App Router Pages\n(/, /login, /pyq, /mock-tests, /tutor, /admin)"]
    API["Route Handlers\n(/api/* + Zod + RBAC + Rate Limit)"]
    Lib["Domain Layer (src/lib/*)\nauth, db, search, csv, ai, rate-limit, algorithms/*"]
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

### Request Flow
1. **UI Layer (`src/app/(app)/*`, `src/components/*`):** Responsive Tailwind views call `/api/*` with `HttpOnly` session cookies attached automatically.
2. **API Layer (`src/app/api/*`):** Enforces CSRF origin checks (`verifyCsrfOrigin()`), session authentication (`requireUser()` / `requireAdmin()`), in-memory rate limiting (`src/lib/rate-limit.ts`), Zod input validation, and `user_id` ownership scoping.
3. **Domain Layer (`src/lib/*`):** Houses `ai.ts`, `auth.ts`, `db.ts`, `search.ts`, `csv.ts`, `rate-limit.ts`, `markdown.ts`, `practice.ts`, `tests.ts`, `validation.ts`, and `algorithms/{scoring,irt,sm2,dag}.ts`.
4. **Persistence Layer (`src/lib/db.ts`):** Manages a singleton `DatabaseSync` connection with WAL journaling, enforced foreign keys, non-destructive additive column migrations, atomic `withTransaction()` helpers, and trigger-maintained FTS5 search.
5. **External AI (`src/lib/ai.ts`):** Reads `GEMINI_API_KEY` exclusively on the server, injects live student SQL context, classifies upstream errors cleanly, and persists chat history in `tutor_threads` / `tutor_messages`.

---

## Database Architecture

> Full technical audit: [DATABASE_REALITY_REPORT.md](./DATABASE_REALITY_REPORT.md)

- **Active Runtime Engine (Dev & Production):** **SQLite (`node:sqlite`)** at `./data/examprep.db` locally (or `DATABASE_PATH=/app/data/examprep.db` in Docker/Render).
  - **25 relational tables + 1 FTS5 virtual table** (`questions_fts`, synced by **7 triggers**).
  - Zero external database server required for local development or single-node persistent-disk hosting.
- **Render Hosting Persistence Note:**
  - `render.yaml` Blueprint configures `plan: starter` with a **`1 GB` persistent disk at `/app/data`** to preserve user accounts, attempts, notes, bookmarks, and uploaded PDFs across restarts/redeploys.
  - The current live **Render Free-tier** demo (`https://examprep-ai-7pgh.onrender.com`) uses **ephemeral container storage** — user accounts and attempts reset on redeploy, while the **1,103-question bank re-seeds idempotently on every boot** via `scripts/render-start.mjs`.
- **Optional PostgreSQL Prep:** `db/schema.postgres.sql`, `scripts/pg-init.mjs`, and `scripts/migrate-sqlite-to-pg.mjs` (plus the `pg` dependency) are **future migration tooling only**. The running Next.js application does **not** connect to PostgreSQL.

---

## Question Bank & Verification Methodology

Frozen counts from the live database (see [QUESTION_BANK_REPORT.md](./QUESTION_BANK_REPORT.md)):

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

- **Question Types:** `801` MCQ · `116` MSQ · `186` Numerical
- **Difficulty Mix:** `670` Easy · `372` Medium · `61` Hard
- **Data Integrity:** `1,103/1,103` FTS5 rows synced · `0` duplicate `(stem, options)` pairs · `0` missing explanations · `0` verified PYQs missing `source_url` · `0` AI-generated items labeled as PYQs.
- **Official PYQ Provenance (`914`):**
  - **GATE CS 2021–2025 (`392`):** 7 official IIT Guwahati QP PDFs + matching answer keys (`45` diagram-dependent and `3` disputed/alternate-key questions excluded — [PYQ_PENDING_DIAGRAM_REVIEW.md](./PYQ_PENDING_DIAGRAM_REVIEW.md)).
  - **NDA & NA (I) 2026 (`266`):** `146` GAT + `120` Mathematics verified against official UPSC QP PDFs and final answer keys ([NG-1](./NON_GATE_PYQ_BATCH_NG1_VERIFICATION_REPORT.md), [NG-2](./NON_GATE_PYQ_BATCH_NG2_VERIFICATION_REPORT.md)).
  - **JEE Main 2026 Session 2 (`256`):** 4 official NTA April shifts (`2 Apr S1`: `68`, `2 Apr S2`: `64`, `4 Apr S1`: `62`, `4 Apr S2`: `62`) matched by Question ID against the official NTA Final Answer Key (`43` diagram items and `1` NTA-dropped item `QID 695278261` excluded — [NG-3](./NON_GATE_PYQ_BATCH_NG3_VERIFICATION_REPORT.md), [NG-4](./NON_GATE_PYQ_BATCH_NG4_VERIFICATION_REPORT.md)).
- **Sample Practice (`189`):** Explicitly labeled **Sample Question**. The `64` NDA & JEE Main sample items are archived (`year = NULL`) so they never pollute the default Official PYQ Bank view.

---

## Authentication & Security

- **Password Hashing (`src/lib/auth.ts`):** Node `crypto.scryptSync` with `64`-byte derived key and per-user `16`-byte random salt, verified via `crypto.timingSafeEqual`.
- **Sessions:** `32`-byte random opaque tokens (`base64url`), stored **hashed (SHA-256)** in `sessions.token_hash` with a **14-day TTL** and lazy expiry pruning. Delivered as `HttpOnly`, `SameSite=Lax` cookies (`Secure` enforced in HTTPS production via `COOKIE_SECURE`).
- **CSRF & Origin Protection:** `verifyCsrfOrigin()` validates request `Origin` headers against `APP_ORIGIN` / request host on state-changing routes.
- **Authorization & Isolation:** Every private API route calls `requireUser()` and scopes reads/writes by `user_id`. Every `/api/admin/*` route enforces `requireAdmin()` server-side (`403 Forbidden` for non-admin accounts).
- **Rate Limiting (`src/lib/rate-limit.ts`):** In-memory per-process bucket limiter protecting sensitive endpoints (5,000-entry bounded map with lazy cleanup).
- **Injection & XSS Defense:** Parameterized SQL prepared statements across all queries (SQLi-tested in `tests/search.test.ts`), `%PDF-` magic-byte checks for paper uploads, and `rehype-sanitize` on all AI Tutor Markdown/KaTeX HTML output.
- **Secret Isolation:** `GEMINI_API_KEY` is read exclusively server-side (`src/lib/env.ts`) and verified absent from client bundles by `npm run db:check`.

---

## AI Tutor & Gemini Integration

Implemented in [`src/lib/ai.ts`](src/lib/ai.ts) using the official `@google/genai` SDK (default model `gemini-3.5-flash-lite`, configurable via `GEMINI_MODEL`):

- **DB-Grounded System Prompt (`buildTutorSystemContext()`):** Injects the student's target exam, daily study goal, overall IRT ability (`θ` + sample count), due SM-2 revision count, bottom 6 weakest practiced concepts from `concept_mastery`, and active question/concept notes — forbidding fabricated statistics.
- **Safe Rendering Pipeline:** Persisted multi-turn messages render via `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, and `rehype-sanitize` for clean equations, tables, code blocks, and Hinglish explanations without XSS risk.
- **Typed Error Classification:** Gracefully surfaces actionable status codes instead of fake fallback responses:
  - `AiNotConfiguredError` (`503`) — displays clear `.env.local` setup message when `GEMINI_API_KEY` is unset
  - `AiRateLimitError` (`429`) — quota / rate limit reached
  - `AiAuthError` (`401`/`403`) — rejected API key
  - `AiUpstreamError` — invalid model (`404`), timeout, or upstream network error

---

## Adaptive Learning Engine & Algorithms

All four core algorithms live in `src/lib/algorithms/` and operate purely on real SQLite records:

| Algorithm | Module | Core Implementation |
|---|---|---|
| **Scoring Engine** | `scoring.ts` | Separate validators for **MCQ** (single index + negative marking), **MSQ** (sorted unique set — exact full-set match, no partial credit), and **Numerical (NAT)** (`±1%` relative tolerance, `Math.abs(s - e) <= 0.01 * Math.max(1, Math.abs(e))`) |
| **1PL Rasch IRT Adaptive Engine** | `irt.ts` | Logistic probability $P(\theta, b) = \frac{1}{1 + e^{-(\theta - b)}}$, Fisher information $I = p(1 - p)$ (peaks at `0.25` when $\theta = b$), decaying-step ability updates clamped to `[-3, 3]`, gentle item difficulty calibration, and confidence-weighted mastery smoothing |
| **SM-2 Spaced Repetition** | `sm2.ts` | Standard SuperMemo-2 quality scale (`0–5`), interval progression (`1 → 6 → round(interval × EF)`), ease-factor floor `1.3`, lapse reset on `q < 3`, plus exponential forgetting-curve retention estimate $R(t) = e^{-t / S}$ |
| **Concept Dependency DAG** | `dag.ts` | DFS cycle detection (`wouldCreateCycle()`) rejecting circular prerequisites on admin edits, Kahn's topological layering (`computeTopologicalLayers()`) for DAG visualization, and backward BFS weak-prerequisite root-cause tracing (`findWeakPrerequisites()`) |

---

## Mock Test Engine & Evaluation

- **Realistic CBT Runner (`/mock-tests/[id]`):** Live countdown timer, Next/Previous navigation, Mark for Review, clickable Question Palette, tab-switch counter, answer autosave (`/api/tests/[id]/answer`), refresh recovery from SQLite state, and auto-submit on expiry.
- **Server-Side Scoring (`/api/tests/[id]/submit`):** Re-evaluates every response server-side using `scoreItem()` (prevents client score tampering), computes exact subject-wise breakdown, accuracy, attempted/unattempted counts, and negative marking.
- **Honest Percentiles:** Never fabricates `100th` percentile when there is only one attempt; displays `"Insufficient comparison data"` until enough peer attempts exist.

---

## Local Setup & Environment Variables

### Prerequisites
- **Node.js `>= 22.13.0`** (required for built-in `node:sqlite`)
- **npm**

### Setup Steps
```bash
# 1. Clone and install dependencies
git clone https://github.com/Rajputharsh0057/ExamPrep-AI.git
cd ExamPrep-AI
npm install

# 2. Configure environment variables (never commit .env.local)
cp .env.example .env.local

# 3. Initialize & seed the full frozen SQLite database (1,103 questions)
npm run db:init
npm run db:seed
node scripts/seed-extra-exams.mjs
node scripts/seed-pyq-batches.mjs
node scripts/seed-sample-expansion.mjs
node scripts/seed-non-gate-batches.mjs
npm run db:check

# 4. (Optional) Register a user at /register, then promote to admin
npm run admin:promote -- your@email.com

# 5. Start the dev server
npm run dev
```

### Example `.env.local`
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
| `GEMINI_MODEL` | Optional (default `gemini-3.5-flash-lite`) | Gemini model identifier |
| `APP_ORIGIN` | Recommended in prod | Canonical origin URL for CSRF checks |
| `COOKIE_SECURE` | Optional (`true` in HTTPS prod) | Set `false` only for local HTTP production builds |
| `DATABASE_URL` | Optional (unused at runtime) | Used only by optional PostgreSQL prep scripts (`pg:*`) |

---

## Testing Instructions

```bash
npm run typecheck    # TypeScript check (tsc --noEmit)
npm test             # Unit & integration tests (tests/*.test.ts via node:test)
npm run db:check     # SQLite integrity, foreign keys, FTS5 sync, counts & client bundle key check
npm run db:backup    # Backup SQLite DB and verify restore integrity
npm run build        # Next.js standalone production build
npm run smoke        # Live HTTP smoke test against a running server
```

Test suites under `tests/`:
- `algorithms.test.ts` — MCQ/MSQ/NAT scoring, negative marking, IRT updates, SM-2 intervals, DAG cycle checks
- `markdown-math.test.ts` — Markdown + KaTeX LaTeX rendering & XSS sanitization
- `search.test.ts` — FTS5 metadata search, combined filters, SQL injection resistance
- `security-and-flows.test.ts` — Auth, RBAC, user data isolation, verified PYQ invariants
- `upgrade-v2.test.ts` — RFC-4180 CSV parser, sort modes, attempted filters, expanded bank integrity

---

## Deployment Instructions

Deploy via **Docker + Render** using the included [`render.yaml`](./render.yaml) Blueprint:

1. Push your verified `master` branch to GitHub.
2. Create a Blueprint / Web Service on Render (`runtime: docker`, `healthCheckPath: /api/health`).
3. **For persistent user data:** Use `plan: starter` (or higher) with a persistent disk mounted at **`/app/data`** and `DATABASE_PATH=/app/data/examprep.db`. Keep instance count at **`1`** (SQLite is single-node).
4. Set secret environment variables in the Render Dashboard (never commit them):
   - `GEMINI_API_KEY`
   - `APP_ORIGIN` (e.g., `https://examprep-ai-7pgh.onrender.com`)
5. On every container boot, `scripts/render-start.mjs` idempotently initializes the schema, seeds the frozen 1,103-question bank, verifies FTS5 sync, and starts Next.js `server.js`.

---

## Limitations & Future Improvements

### Current Limitations
- **Free-Tier Storage Ephemerality:** The live Render Free-tier deployment does not attach a persistent disk, so user accounts, attempts, and notes reset on redeploys (unlike the `plan: starter` configuration in `render.yaml`).
- **Single-Node SQLite:** Active runtime uses SQLite (`node:sqlite`); PostgreSQL migration scripts are prepared but not wired into runtime routes.
- **Partial Official PYQ Coverage:** `GATE CS` (`2015–2018` official IIT Guwahati PDFs return HTTP `404`), `NEET UG`, `CDS`, `UPSC Prelims`, `SSC CGL`, `IBPS PO`, and `RRB NTPC` still rely on clearly labeled sample questions or have not yet been extracted; `45` GATE diagram items and `43` JEE Main diagram items remain excluded pending image/SVG support.
- **Minor Known UI Cosmetic Item:** Inside the mock-test runner view, verified JEE Main questions can display a legacy `PYQ (Pending Verification)` badge label even though the database record and `/pyq` Question Bank mark them `verified_official`.

### Future Improvements
- Wire runtime database access to async **PostgreSQL (e.g., Neon)** for durable, serverless multi-instance deployment on free-tier hosting.
- Replace the single-process in-memory rate limiter (`src/lib/rate-limit.ts`) with distributed rate limiting (e.g., Redis) for multi-instance deployments.
- Add SVG/image rendering support to import the excluded diagram-dependent GATE CSE and JEE Main PYQs.
- Expand official PYQ coverage to remaining exams (`UPSC Prelims`, `CDS`, `NEET UG`, earlier `JEE Main`/`NDA` years) when approved.
- Align the mock-test runner badge label with the `verification_status` returned by `/api/questions`.

---

## Additional Documentation

- [DATABASE_REALITY_REPORT.md](./DATABASE_REALITY_REPORT.md) — SQLite vs PostgreSQL technical audit
- [QUESTION_BANK_REPORT.md](./QUESTION_BANK_REPORT.md) — Exam-wise & subject-wise question counts
- [PYQ_IMPORT_GUIDE.md](./PYQ_IMPORT_GUIDE.md) — JSON/CSV schema & official import rules
- [PYQ_PENDING_DIAGRAM_REVIEW.md](./PYQ_PENDING_DIAGRAM_REVIEW.md) — Excluded diagram-dependent PYQs
- [OFFICIAL_PYQ_SOURCE_INVENTORY.md](./OFFICIAL_PYQ_SOURCE_INVENTORY.md) — Verified official archive links
- [NON_GATE_PYQ_BATCH_NG1_VERIFICATION_REPORT.md](./NON_GATE_PYQ_BATCH_NG1_VERIFICATION_REPORT.md) · [NG-2](./NON_GATE_PYQ_BATCH_NG2_VERIFICATION_REPORT.md) · [NG-3](./NON_GATE_PYQ_BATCH_NG3_VERIFICATION_REPORT.md) · [NG-4](./NON_GATE_PYQ_BATCH_NG4_VERIFICATION_REPORT.md) — NDA & JEE Main 2026 verification reports
- [RENDER_DEPLOYMENT.md](./RENDER_DEPLOYMENT.md) — Step-by-step Render deployment guide
- [ARCHITECTURE.md](./ARCHITECTURE.md) · [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md) · [BACKEND_GUIDE.md](./BACKEND_GUIDE.md) · [DATABASE_GUIDE.md](./DATABASE_GUIDE.md) · [API_GUIDE.md](./API_GUIDE.md) · [ALGORITHMS_GUIDE.md](./ALGORITHMS_GUIDE.md) · [INTERVIEW_PREPARATION.md](./INTERVIEW_PREPARATION.md)

---

## Author

**Harsh Rajput**
- GitHub: [@Rajputharsh0057](https://github.com/Rajputharsh0057)
- Repository: [Rajputharsh0057/ExamPrep-AI](https://github.com/Rajputharsh0057/ExamPrep-AI)
