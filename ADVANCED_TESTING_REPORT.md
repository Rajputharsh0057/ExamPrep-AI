# ExamPrep AI — Advanced Testing Report

**Date:** 2026-12-27  
**Project Directory:** `C:\Users\User\.gemini\antigravity\scratch\examprep-ai`  
**Schema Version:** `1.1.0`  
**Deployment Status:** Not deployed (local verification complete)

> **Security Note:** No API keys, password hashes, session tokens, or secret values are included in this report.

---

## 1. Executive Summary

| Area | Status | Evidence |
|---|---|---|
| **Database Integrity & Persistence** | **PASS** | `PRAGMA integrity_check = ok`, `0` FK errors, `56/56` FTS5 sync, full persistence across logout/re-login verified |
| **Gemini AI Tutor (Live)** | **PASS** | Fixed deprecated model `gemini-2.5-flash` (`404`) → `gemini-3.5-flash-lite`; Turn 1 (`200`, 195 tokens), Turn 2 follow-up (`200`), & AI Mistake Explainer (`200`) all live verified |
| **Adaptive Engine (1PL Rasch IRT)** | **PASS** | Live `theta` dropped (`0.01 → -0.49`) on 3 wrong answers, rose (`-0.49 → +0.10`) on 4 right answers, weak topics detected, bounded `[0, 1]` mastery |
| **Exam Intelligence** | **PASS** | Exam DNA totals/year sums exact, Concept DAG acyclic & Kahn topological order verified, Readiness Score bounded `[0, 100]`, percentile `insufficient_data` → mid-rank transition verified (`N=5`) |
| **Security & Isolation** | **PASS** | `0` secrets in UI/client bundles (`.next/static`), unauth `401`, student RBAC `403`, cross-user isolation `404`, CSRF `403`, SQLi neutralized, Zod `400` |
| **Unit Tests / Typecheck / Build** | **PASS** | `13/13` unit tests, `tsc --noEmit` (`0` errors), `next build` clean in `4.7s` (19 UI pages + 40 API routes) |
| **ESLint (`npm run lint`)** | **NOT CONFIGURED** | `eslint` is not installed in `node_modules` |
| **Cloud PostgreSQL** | **READY (NOT LIVE)** | `prisma/schema.prisma` & `db/schema.postgres.sql` exist; `DATABASE_URL` is not configured locally |

---

## 2. Database Testing & Live Records Status

Executed via [scripts/db-integrity-check.mjs](file:///C:/Users/User/.gemini/antigravity/scratch/examprep-ai/scripts/db-integrity-check.mjs) against `./data/examprep.db`:

- **`PRAGMA integrity_check`:** `ok`
- **`PRAGMA foreign_key_check`:** `[]` (0 violations)
- **Tables:** `29` (including FTS5 virtual shadow tables)
- **FTS5 Sync:** `questions = 56`, `questions_fts = 56`
- **Source Labeling:** `56/56` starter questions are `source_type = 'sample'` with `0` missing `source_note` entries
- **Orphan / Out-of-Bounds Checks:** `0` orphan `test_items`, `0` orphan `question_attempts`, `0` orphan `concept_edges`, `0` out-of-bounds `mastery_score` (`[0, 1]`), `0` out-of-bounds `theta` (`[-3, +3]`)
- **Existing Real User Records Preserved:** `users: 1`, `attempts: 4`, `test_sessions: 1`, `test_items: 3`, `revision_cards: 3`
- **Persistence Across Logout / Re-Login (`scripts/advanced-test.mjs` on isolated DB copy):** Verified bookmarks, personal notes, Pomodoro study-timer minutes, question attempts, and submitted mock test results survive session revocation and re-login intact.

---

## 3. Gemini AI Tutor & Mistake Explainer Testing

### Root Cause of Earlier `502 AI_UPSTREAM_ERROR`
- Rotated `GEMINI_API_KEY` in `.env.local` had clean formatting (no wrapping quotes, no whitespace, length 53).
- Safe diagnostic request to Google Gemini API returned:
  - `HTTP_STATUS: 404 (NOT_FOUND)` — *"This model `models/gemini-2.5-flash` is no longer available to new users. Please update your code to use `models/gemini-3.5-flash-lite`."*

### Fixes Applied
1. Updated `GEMINI_MODEL` to `gemini-3.5-flash-lite` in `.env.local` (without touching or logging the API key), `.env.example`, `src/lib/env.ts`, `docker-compose.yml`, and `render.yaml`.
2. Hardened `src/lib/ai.ts` with typed error classification (`AiNotConfiguredError` → `503`, `AiRateLimitError` → `429`, `AiAuthError` → `502`, `404` model-not-found hint → `502`, `AiUpstreamError` → `502`).
3. Updated `src/app/api/tutor/threads/[id]/messages/route.ts` to wrap user + assistant message writes inside a transaction **only after** Gemini responds — preventing orphan user messages when upstream calls fail.
4. Added sliding-window rate limiting (`15 / min`) to `src/app/api/ai/explain-mistake/route.ts`.

### Live Retest Results (`scripts/test-gemini-live.mjs` on isolated DB copy)
- `GET /api/tutor/status` → `HTTP 200`, `configured: true`, `model: gemini-3.5-flash-lite`
- **Turn 1** (step-by-step explanation grounded in live SQLite RAG context) → **`HTTP 200`**, `648` chars, `195` completion tokens
- **Turn 2** (multi-turn follow-up in same thread) → **`HTTP 200`**, `722` chars
- **`POST /api/ai/explain-mistake`** (real wrong attempt breakdown) → **`HTTP 200`**, `2788` chars

---

## 4. Adaptive Engine Testing (`scripts/advanced-test.mjs`)

- **3 consecutive deliberate wrong answers:** `theta` moved **`0.01 → -0.49`** (monotonic decrease, bounded mastery `[0, 1]`).
- **4 consecutive correct answers:** `theta` moved **`-0.49 → +0.10`** (monotonic increase).
- **Next-question selection (`POST /api/adaptive/next`):** Returns `selection.reasons`, `probability`, Fisher `information`, `conceptMastery`, and live `difficulty_b`.
- **Weak-topic detection:** Confirmed `6` weak concepts surfaced in `/api/analytics` after deliberate misses; Exam Readiness Score stayed bounded (`39 / 100`).

---

## 5. Exam Intelligence Testing

- **Exam DNA (`/api/exam-dna`):** Sum of topic `questionCount` equals `totalQuestions`; sum of `byYear` counts equals each topic's `questionCount`; `sourceBreakdown` explicitly labels all 56 starter rows as `sample`.
- **Concept Dependency Map (`/api/concept-map`):** `hasCycle === false`; every edge `(prerequisite_id -> concept_id)` satisfies Kahn topological ordering `index(prereq) < index(concept)`.
- **Percentile Honesty (`/api/tests/:id/results`):** Verified `percentile === null` and `percentileStatus === 'insufficient_data'` when `N < 5`; after creating 4 additional submitted tests in the isolated DB copy (`N = 5`), cleanly transitioned to mid-rank percentile (`90%ile`).
- **Sample vs Official PYQ Labeling:** All 56 starter questions carry `source_type = 'sample'` and explicit `source_note`.

---

## 6. Security & Isolation Testing

- **Secret Scan (`src/components`, `src/app` excluding `/api`, `.next/static`):** `0` references to `GEMINI_API_KEY`, `DATABASE_URL`, `password_hash`, or `token_hash`; `0` occurrences of the real API key inside compiled `.next/static` bundles.
- **Unauthenticated Access:** All 7 tested protected routes (`/api/analytics`, `/api/tests`, `/api/notes`, `/api/bookmarks`, `/api/study-time`, `/api/tutor/threads`, `/api/admin/users`) returned `HTTP 401`.
- **RBAC Enforcement:** Student account blocked with `HTTP 403` on `/api/admin/users`, `POST /api/admin/exams`, and `POST /api/admin/concepts/edges`.
- **Cross-User Isolation:** User B blocked with `HTTP 404` on User A's mock test results, personal notes (`DELETE`), and tutor threads.
- **Auth Hardening:** Case-insensitive duplicate email returns `409`; invalid password returns `401`; `password_hash` omitted from API payloads.
- **CSRF & Validation:** Spoofed `Origin: https://evil-attacker.example` rejected with `403`; SQL injection payload in FTS5 search neutralized cleanly; Zod rejects empty note and out-of-range SM-2 quality `99` with `400`.
- **Static Route Audit:** `46/46` API route files checked for CSRF/auth/admin/isolation guards (`0` issues).

---

## 7. Automated Test Suites Executed

| Command / Suite | Result |
|---|---|
| `npm test` (unit tests) | **`13 / 13` PASS** |
| `scripts/advanced-test.mjs` (isolated DB copy) | **`16 / 16` PASS** |
| `scripts/test-gemini-live.mjs` (live Gemini API, isolated DB copy) | **PASS** (status, turn 1, turn 2, mistake explainer all `HTTP 200`) |
| `npm run typecheck` | **`0` errors** |
| `npm run build` | **PASS** (`4.7s` compile, 19 UI pages + 40 API routes) |
| Previous smoke check (`scripts/smoke-test.mjs`) | **`15 / 15` PASS** (all 17 authenticated sidebar pages `HTTP 200`) |

---

## 8. Bugs Discovered & Fixed During Advanced Testing

1. **Deprecated Gemini model (`404 NOT_FOUND`):** `gemini-2.5-flash` caused `502 AI_UPSTREAM_ERROR` for new keys → updated default & `.env.local` to `gemini-3.5-flash-lite` and added explicit `404` model-error guidance.
2. **Orphan user messages on AI failure:** `POST /api/tutor/threads/[id]/messages` saved user messages before Gemini responded → moved both inserts into a post-success transaction.
3. **Missing rate limit on AI Mistake Explainer:** Added per-user sliding-window limit (`15 / min`) to `POST /api/ai/explain-mistake`.
4. **Adaptive selector transparency:** Added `conceptMastery` to `/api/adaptive/next` response `selection` payload.
5. **Earlier audit fixes retained:** Percentile `insufficient_data` gate (`N < 5`), non-destructive `source_note` column, server-anchored timer & refresh recovery, immediate tab-switch persistence, flush-before-submit, dynamic Readiness Score reweighting, parameterized `?` SQL in `/api/questions`, valid Tailwind heatmap grid classes.

---

## 9. Remaining Limitations & External Requirements

- **ESLint:** Not installed in `package.json`; `npm run lint` is not configured (`ignoreDuringBuilds: true` in `next.config.ts`).
- **PostgreSQL / Supabase:** `DATABASE_URL` is not configured and `psql`/Docker are absent locally, so runtime uses real SQLite (`data/examprep.db`). PostgreSQL schemas are ready in `prisma/schema.prisma` and `db/schema.postgres.sql`.
- **Official PYQ Content:** All 56 starter questions are honestly labeled `Sample Question`; official PYQ PDFs/questions must be uploaded by an Admin via `/admin` (`Exams & PDFs` / `Bulk Import`).
- **Rate Limiter:** In-memory sliding window (`src/lib/rate-limit.ts`) is ideal for single-node/local runs; move to Redis/Upstash for multi-instance production.
- **Visual Browser Screenshot Testing:** All routes were verified via HTTP `200` and responsive Tailwind CSS layout classes; automated headless-browser visual screenshots were not run inside this terminal session.
- **Notice for Running Dev Server:** Restart `npm run dev` (if already running) so it picks up the updated `GEMINI_MODEL=gemini-3.5-flash-lite` from `.env.local`.
