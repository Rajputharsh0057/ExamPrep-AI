# ExamPrep AI — Architecture Specification

## 1. System Overview

ExamPrep AI is a full-stack, database-backed competitive exam preparation platform built on **Next.js (App Router)** with **TypeScript**, **React 19**, **Tailwind CSS**, and a **real ACID relational SQL database** (`node:sqlite` with WAL mode + FTS5 locally, with an explicit PostgreSQL production schema in `db/schema.postgres.sql`).

```mermaid
flowchart TB
  Browser["Browser (React 19 + App Router UI)"]
  MW["Next.js Route Protection & CSRF Checks"]
  API["Next.js API Route Handlers (/api/*)"]
  Auth["Auth & Session Service (scrypt + SHA-256 opaque cookies)"]
  Engines["Core Domain Engines"]
  DNA["Exam DNA Engine (SQL Aggregations)"]
  Graph["Concept DAG Engine (Kahn Topo Sort + DFS Cycle Check)"]
  Adaptive["Adaptive Engine (1PL Rasch IRT + Mastery Gate)"]
  SM2["Smart Revision Engine (SM-2 + Forgetting Curve)"]
  Scorer["Mock Test Engine (Server Timer + Negative Marking)"]
  Tutor["AI Tutor Service (@google/genai + Live DB RAG)"]
  DB[("SQLite (WAL + FTS5) / Postgres")]
  Gemini["Google Gemini API (requires GEMINI_API_KEY)"]

  Browser --> MW --> API
  API --> Auth --> DB
  API --> Engines
  Engines --> DNA --> DB
  Engines --> Graph --> DB
  Engines --> Adaptive --> DB
  Engines --> SM2 --> DB
  Engines --> Scorer --> DB
  Engines --> Tutor --> DB
  Tutor -->|"Only when GEMINI_API_KEY is set"| Gemini
```

## 2. Database Schema (Relational ER Model)

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ question_attempts : logs
  users ||--o{ bookmarks : saves
  users ||--o{ test_sessions : takes
  users ||--o{ concept_mastery : tracks
  users ||--o{ revision_cards : reviews
  users ||--o{ tutor_threads : chats
  exams ||--o{ subjects : contains
  subjects ||--o{ topics : contains
  topics ||--o{ concepts : defines
  concepts ||--o{ concept_edges : prerequisite_of
  concepts ||--o{ questions : tags
  questions ||--o{ question_attempts : receives
  test_sessions ||--o{ test_items : snapshots
  revision_cards ||--o{ revision_logs : records
  tutor_threads ||--o{ tutor_messages : stores
```

### Key Integrity Guarantees
- `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` enabled on every connection.
- Parameterized prepared statements everywhere — zero raw SQL interpolation.
- Unique constraints prevent duplicate bookmarks, duplicate test items, duplicate edges, duplicate revision cards per `(user_id, concept_id/question_id)`, and duplicate mastery rows.
- Server-authoritative timestamps and scoring: the client never sends correctness, scores, mastery deltas, or SM-2 intervals.
- Opaque session tokens (`32` random bytes, `base64url`): only `SHA-256(token)` is persisted in `sessions.token_hash`.

## 3. Core Algorithms

### 3.1 Authentication & Security
- Passwords hashed with Node `crypto.scryptSync` using a unique 16-byte random salt per user, key length 64 bytes (`N=16384, r=8, p=1`), stored as `scrypt$<salt_hex>$<hash_hex>`, verified with `crypto.timingSafeEqual`.
- Session cookies: `HttpOnly; SameSite=Lax; Path=/` (and `Secure` in production HTTPS).
- CSRF protection: every non-GET/HEAD/OPTIONS API request checks `Origin` / `Host` match when `Origin` is present.
- In-memory sliding-window rate limiter for `/api/auth/*` and `/api/tutor/*`.
- Strict `zod` validation on all request bodies and query parameters.

### 3.2 Exam DNA (Statistical Blueprint)
- Computed purely from SQL aggregations over `questions`, `topics`, `subjects`, `concepts`, and the user's `question_attempts`:
  - Year-by-topic frequency matrix (`year × topic → question count`)
  - Topic weightage `% = (topic_questions / exam_questions) × 100`
  - Difficulty mix (`easy`, `medium`, `hard`) per subject/topic
  - High-yield ROI score: `ROI = normalized_weightage × (1 - clamp(user_accuracy, 0, 0.95)) × (1 + difficulty_avg / 5)`
  - Recurring concept frequency ranking & paper blueprint generator

### 3.3 Concept Dependency Map (DAG)
- Directed edges `(prerequisite_id -> concept_id, weight)` stored in `concept_edges`.
- Before inserting any new edge, DFS checks reachability from `concept_id` to `prerequisite_id` to reject cycles with HTTP `409`.
- **Kahn's Algorithm** produces topological layers (`depth`) for deterministic SVG layout.
- Weak-root-cause tracing walks ancestors recursively and flags any prerequisite with `mastery_score < 0.6` so students fix foundations before tackling dependent topics.

### 3.4 Adaptive Engine (1PL Rasch IRT + Prerequisite Gate)
- Each student has a live ability estimate $\theta$ (initialized at `0.0`, bounded `[-3.0, +3.0]`, stored per subject in `student_ability`).
- Each question has difficulty $b \in [-3.0, +3.0]$ derived from its calibrated difficulty rating (`easy = -1.2`, `medium = 0.0`, `hard = +1.3`, refined by real attempt data).
- Predicted success probability:
  $$P(\text{correct} \mid \theta, b) = \frac{1}{1 + e^{-(\theta - b)}}$$
- Update step after an attempt $y \in \{0, 1\}$:
  $$\theta_{\text{new}} = \theta + K \cdot (y - P(\text{correct}))$$
  where $K = \max\left(0.12, \frac{0.45}{1 + 0.08 \cdot n}\right)$ decays gently with sample size $n$.
- Item information at $\theta$:
  $$I(\theta, b) = P \cdot (1 - P)$$
- Next-question selection combines:
  1. Maximum Fisher information $I(\theta, b)$ (peaks when $b \approx \theta$)
  2. Exam DNA weightage bonus
  3. Prerequisite readiness gate (penalizes questions whose concept has unmastered prerequisites unless explicitly disabled)
  4. Recency penalty (avoids repeating recently answered questions)

### 3.5 Smart Revision (SM-2 + Forgetting Curve)
- Quality score $q \in \{0, 1, 2, 3, 4, 5\}$ mapped from UI actions (`Again=1`, `Hard=3`, `Good=4`, `Easy=5`):
  - If $q < 3$: `repetitions = 0`, `interval_days = 1`, `lapses += 1`
  - Else:
    - `repetitions = 0 → interval = 1`
    - `repetitions = 1 → interval = 6`
    - `repetitions >= 2 → interval = round(interval × ease_factor)`
    - `repetitions += 1`
  - Ease factor update:
    $$EF' = \max\left(1.3, EF + \left(0.1 - (5 - q)(0.08 + (5 - q) \cdot 0.02)\right)\right)$$
- Retention estimate (exponential forgetting curve):
  $$R(t) = e^{-t / S}$$
  where $t$ is elapsed days since last review and stability $S = \max(1, \text{interval\_days} \times (EF / 2.5))$.

### 3.6 AI Tutor (Real Gemini API + DB RAG)
- Uses `@google/genai` with `process.env.GEMINI_API_KEY` (and optional `GEMINI_MODEL`, default `gemini-2.5-flash`).
- Injects live SQL context into the system prompt: target exam, top weak concepts, prerequisite gaps, due revision count, recent incorrect attempts, and (if triggered from a question) the exact question stem, options, correct answer, explanation, and the user's chosen option.
- **Zero fake fallback**: if `GEMINI_API_KEY` is missing, `POST /api/tutor/threads/[id]/messages` returns HTTP `503` with `{ code: "AI_NOT_CONFIGURED", requiredEnv: "GEMINI_API_KEY" }`.

## 4. API Surface

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me` |
| Exams | `GET /api/exams`, `GET /api/exams/[slug]`, `POST /api/admin/exams`, `PATCH /api/admin/exams/[id]` |
| Subjects / Topics / Concepts | `GET /api/concepts`, `POST /api/admin/concepts`, `POST /api/admin/concepts/edges`, `DELETE /api/admin/concepts/edges/[id]` |
| PYQ Bank | `GET /api/questions`, `GET /api/questions/[id]`, `POST /api/questions/[id]/attempt`, `POST /api/questions/[id]/bookmark`, `POST /api/admin/questions`, `POST /api/admin/questions/import` |
| Mock Tests | `GET /api/tests`, `POST /api/tests`, `GET /api/tests/[id]`, `PATCH /api/tests/[id]/answer`, `POST /api/tests/[id]/submit`, `GET /api/tests/[id]/results` |
| Exam DNA | `GET /api/exam-dna` |
| Concept Map | `GET /api/concept-map` |
| Adaptive Engine | `GET /api/adaptive/state`, `POST /api/adaptive/next`, `POST /api/adaptive/answer` |
| Smart Revision | `GET /api/revision`, `POST /api/revision`, `POST /api/revision/[id]/review`, `PATCH /api/revision/mistakes/[id]` |
| AI Tutor | `GET /api/tutor/status`, `GET /api/tutor/threads`, `POST /api/tutor/threads`, `GET /api/tutor/threads/[id]`, `POST /api/tutor/threads/[id]/messages`, `DELETE /api/tutor/threads/[id]` |
| Analytics | `GET /api/analytics` |

## 5. Directory Layout

```text
examprep-ai/
├── ARCHITECTURE.md
├── PROJECT_GUIDE.md
├── Dockerfile
├── docker-compose.yml
├── render.yaml
├── .env.example
├── package.json
├── next.config.ts
├── tsconfig.json
├── db/
│   ├── schema.sql                # SQLite schema (WAL + FTS5)
│   └── schema.postgres.sql       # PostgreSQL migration schema for managed cloud DB
├── scripts/
│   ├── init-db.mjs               # Applies schema idempotently
│   ├── seed.mjs                  # Seeds verified exams, syllabus DAG, and PYQs
│   ├── promote-admin.mjs         # Promotes a registered email to admin
│   └── smoke-test.mjs            # End-to-end HTTP smoke test against running server
├── tests/
│   ├── algorithms.test.ts        # Unit tests: SM-2, IRT, Kahn DAG, scoring
│   └── api-integration.test.ts   # Real SQLite integration tests
└── src/
    ├── lib/
    │   ├── db.ts                 # Singleton node:sqlite DatabaseSync connection + helpers
    │   ├── env.ts                # Typed environment config & AI availability check
    │   ├── auth.ts               # scrypt, opaque sessions, cookies, RBAC, CSRF
    │   ├── rate-limit.ts         # Sliding window rate limiter
    │   ├── validation.ts         # Shared Zod schemas
    │   ├── algorithms/
    │   │   ├── sm2.ts            # Spaced repetition & forgetting curve
    │   │   ├── irt.ts            # 1PL Rasch adaptive ability & question selector
    │   │   ├── dag.ts            # Kahn topo-sort, cycle check, weak root-cause
    │   │   └── scoring.ts        # Server-authoritative mock test scoring
    │   ├── ai.ts                 # Real @google/genai client + SQL RAG context builder
    │   └── format.ts             # Safe formatters
    ├── components/               # Reusable UI components (Navbar, Shell, Charts, Math)
    └── app/
        ├── globals.css           # Design tokens & Tailwind v4 styles
        ├── layout.tsx            # Root layout + fonts
        ├── page.tsx              # Public landing page
        ├── (auth)/login|register
        ├── (app)/dashboard
        ├── (app)/exams|exams/[slug]
        ├── (app)/pyq
        ├── (app)/mock-tests|mock-tests/[id]|mock-tests/[id]/results
        ├── (app)/exam-dna
        ├── (app)/concept-map
        ├── (app)/adaptive
        ├── (app)/revision
        ├── (app)/tutor
        ├── (app)/analytics
        ├── (app)/settings
        ├── (app)/admin
        └── api/...               # Full REST backend
```
