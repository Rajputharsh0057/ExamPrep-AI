# Interview Preparation Guide (Hinglish)

Is file mein **ExamPrep AI** project ke top **15 Full-Stack & System Design interview questions** aur crisp answers hain!

### Q1. Project ko 60 seconds mein kaise explain karoge?
"Maine **ExamPrep AI** banaya hai — ek full-stack adaptive competitive exam prep web platform (Next.js, React, TypeScript, Tailwind CSS, SQLite/PostgreSQL). Ismein real salted-`scrypt` auth, FTS5 searchable question bank (9 exams, clearly labeled sample vs official PYQs), server-timed CBT mock test engine, inline PDF viewer, Exam DNA trend analytics, Kahn's topo-sort Concept DAG, 1PL Rasch IRT adaptive engine, SM-2 spaced repetition, study timer, notes, bookmarks, aur live Gemini AI Tutor (RAG context ke saath) included hain."

### Q2. Stateless JWT ke badle DB-backed opaque session cookies kyun use kiye?
Kyunki JWT logout hone par instantly revoke nahi ho sakta (jab tak expiry na ho). Opaque 32-byte tokens ka sirf **SHA-256 hash** `sessions` table mein rakha hai, toh logout/compromise par 1 `DELETE` query se session turant kill ho jaata hai. Plus `HttpOnly` + `SameSite=Lax` cookies XSS aur basic CSRF se bachati hain.

### Q3. Mock Test Engine mein cheating kaise roki?
1. Active test API (`GET /api/tests/:id`) kabhi bhi `correct_answer_json` ya `explanation` nahi bhejti.
2. Timer client clock par trust nahi karta — server `ends_at` compare karke expired test ko auto-finalize karta hai.
3. Grading sirf server par `test_sessions` submission transaction mein hoti hai.
4. `visibilitychange` listener tab-switches log karta hai.

### Q4. SQL Injection aur XSS kaise prevent kiye?
- **SQL Injection**: Har query mein parameterized prepared statements (`?` placeholders). Kabhi string concatenation nahi. FTS5 search query bhi `sanitizeFtsQuery()` se tokens clean karke quoted banayi jaati hai.
- **XSS**: React automatically JSX escape karta hai; koi `dangerouslySetInnerHTML` use nahi kiya; `HttpOnly` cookies aur `X-Content-Type-Options: nosniff` headers set hain.

### Q5. Concept Dependency Map mein cycle kaise rokte ho?
Edge `(prerequisite -> concept)` insert karne se pehle DFS se check karte hain ki kya `prerequisite` already `concept` se reachable hai. Agar haan, toh adding edge cycle banata → `HTTP 409 Conflict` return! Layout ke liye **Kahn's Topological Sort** use hota hai (`O(V + E)`).

### Q6. Adaptive Engine ka math explain karo.
1PL Rasch IRT model: $P(\text{correct}) = \frac{1}{1 + e^{-(\theta - b)}}$. Student ability $\theta$ ko decaying step update $\theta + K(y - P)$ se update karte hain. Agla question **Fisher Information** $I = P(1-P)$ maximize karke choose hota hai (peak when $b \approx \theta$), saath mein Exam DNA weightage aur Concept DAG readiness gate lagta hai.

### Q7. SM-2 Spaced Repetition kya hai?
Memory retention ke liye optimal review interval schedule karta hai: fail hone par interval reset (`1d`, `lapses++`); pass hone par `1d -> 6d -> interval * ease_factor`. Ease factor Floor `1.3` hota hai taaki card kabhi permanently stuck na ho.

### Q8. SQLite vs PostgreSQL kab choose karte ho?
SQLite local/single-container apps ke liye zero-config aur super fast hai (WAL mode concurrent reads deta hai). Lekin SQLite single-writer hai — multi-instance horizontal scaling ke liye PostgreSQL (`prisma/schema.prisma` + `db/schema.postgres.sql`) best hai.

### Q9. PDF upload ko secure kaise banaya?
Admin-only RBAC check, 15 MB size limit, `%PDF-` magic-byte header validation (extension spoof rokne ke liye), sanitized filename + `path.basename()` (path traversal rokne ke liye), aur `X-Content-Type-Options: nosniff` header.

### Q10. External API key missing ho toh app kya karta hai?
Fake/hardcoded LLM response **bilkul nahi** bheja jaata. Backend honestly `HTTP 503` `{ code: "AI_NOT_CONFIGURED", requiredEnv: "GEMINI_API_KEY" }` return karta hai aur UI exact setup instruction dikhata hai.

### Q11. `withTransaction` kyun zaroori hai mock test submit mein?
Agar scoring ke beech mein server crash ho jaaye toh partial state (marks saved, attempt missing, SM-2 missing) nahi banna chahiye. `BEGIN IMMEDIATE ... COMMIT` (aur error par `ROLLBACK`) poora grading atomically complete karta hai.

### Q12. FTS5 search `LIKE '%word%'` se better kyun hai?
`LIKE '%word%'` full table scan (`O(N)`) karta hai. SQLite FTS5 inverted index use karta hai, aur DB triggers (`AFTER INSERT/UPDATE/DELETE`) index ko automatic sync rakhte hain!

### Q13. Next.js Server Component vs Client Component?
Server Component browser ko JS bundle nahi bhejta aur server secrets/DB directly access kar sakta hai (e.g. `(app)/layout.tsx` auth check). Client Component (`"use client"`) interactivity (state, timers, Recharts, forms) handle karta hai.

### Q14. Rate limiting kaise lagaya aur prod mein kaise scale karoge?
Abhi in-memory sliding window (`src/lib/rate-limit.ts`) `/api/auth/*` aur `/api/tutor/*` par laga hai. Multi-instance prod mein isko Redis (`INCR` + `EXPIRE`) ya Upstash par move karenge.

### Q15. Naye developer ke liye project onboarding?
[PROJECT_GUIDE.md](./PROJECT_GUIDE.md) → `db/schema.sql` → `src/lib/auth.ts` → `src/lib/algorithms/*` → `src/app/api/*` → `scripts/smoke-test.mjs`!
