# Backend Guide (Hinglish — Beginner Friendly)

Is guide mein samjho ki **ExamPrep AI** ka Backend (`src/app/api/*` aur `src/lib/*`) kaise kaam karta hai — request receive karne se lekar security, validation, scoring, aur response bhejne tak!

## 1. Backend Kahan Hai?
Next.js App Router mein `src/app/api/.../route.ts` har file ek real HTTP API endpoint hoti hai.
- `GET` → data read karne ke liye
- `POST` → naya record create ya action run karne ke liye
- `PATCH` → partial update (jaise autosave answer ya profile update)
- `DELETE` → record delete karne ke liye

## 2. Core Helper Files (`src/lib/`)
| File | Kaam (Simple Hinglish mein) |
|---|---|
| `src/lib/db.ts` | Database connection manager (`node:sqlite`, WAL mode, foreign keys, `withTransaction`). |
| `src/lib/auth.ts` | Password hashing (`scrypt` + unique salt), session cookie creation/revocation (`SHA-256`), `requireUser()`, `requireAdmin()`, CSRF Origin check. |
| `src/lib/validation.ts` | **Zod schemas** — har request body ko validate karta hai taaki galat ya malicious data DB tak na pahunche. |
| `src/lib/rate-limit.ts` | Sliding-window rate limiter — brute-force login aur AI spam rokta hai. |
| `src/lib/practice.ts` | Shared transaction: attempt check → marks → IRT $\theta$ update → concept mastery update → SM-2 card queue → `study_events` log! |
| `src/lib/tests.ts` | Mock test grading & atomic finalization (`finalizeTestSession`). |
| `src/lib/ai.ts` | Real `@google/genai` client + live SQL RAG context builder (no fake AI fallback!). |
| `src/lib/env.ts` | Environment variables (`GEMINI_API_KEY`, `DATABASE_PATH`, `COOKIE_SECURE`) read karne ka safe wrapper. |

## 3. Authentication Flow Step-by-Step
1. **Signup (`POST /api/auth/register`)**:
   - Email & password Zod se validate hote hain (password min 8 chars).
   - Node's `crypto.scryptSync(password, randomSalt, 64)` se password hash banta hai (`scrypt$<salt>$<hash>`). Plain password **kabhi** save nahi hota!
   - DB mein `users` row insert hoti hai (`role = 'student'`).
   - 32 random bytes ka opaque session token generate hota hai. DB mein sirf uska **SHA-256 hash** save hota hai (`sessions.token_hash`).
   - Browser ko `HttpOnly; SameSite=Lax` cookie milta hai (JS `document.cookie` se padh nahi sakta — XSS safe!).
2. **Protected Route (`requireUser()`)**:
   - Cookie padhta hai → `SHA-256` hash nikalta hai → `sessions` table mein check karta hai ki expire toh nahi hua → valid ho toh `user` return karta hai, warna `401 Unauthorized`!
3. **Admin Route (`requireAdmin()`)**:
   - Pehle `requireUser()`, phir check `user.role === 'admin'`. Student ko `403 Forbidden` milta hai!
4. **Logout (`POST /api/auth/logout`)**:
   - DB se session row DELETE + cookie clear! Turant revoke!

## 4. Mock Test Scoring Kyun Server Par Hoti Hai?
Agar hum browser par scoring karte toh koi bhi `F12` khol kar marks badal sakta tha!
Isliye ExamPrep AI mein:
- Test start hote waqt `GET /api/tests/:id` **correct_answer_json aur explanation kabhi nahi bhejta!**
- Countdown timer server ke `ends_at` timestamp se verify hota hai.
- Submit (`POST /api/tests/:id/submit`) par backend DB ke `questions` table se asli answer padh kar marks calculate karta hai:
  - Right: `+positive_marks`
  - Wrong: `-negative_marks`
  - Skipped: `0`
- Percentile bhi real DB `test_sessions` ke peer rows se calculate hota hai (exact cohort `N` show karke).

## 5. PDF Upload Security (`/api/papers`)
- Sirf Admin upload kar sakta hai (`requireAdmin()`).
- Max size `15 MB`.
- File ke pehle 5 bytes check hote hain (`%PDF-`) taaki koi fake executable/HTML file `.pdf` naam se upload na kar sake.
- Serve karte waqt `path.basename()` + `X-Content-Type-Options: nosniff` lagta hai (path traversal safe!).

## 6. AI Tutor & Mistake Explainer Honesty
Agar `.env.local` mein `GEMINI_API_KEY` nahi hai:
- Backend **kabhi fake answer generate nahi karta**!
- Seedha `HTTP 503` with `{ code: "AI_NOT_CONFIGURED", requiredEnv: "GEMINI_API_KEY" }` return karta hai.
- Key lagate hi real Google Gemini API live RAG context (aapke weak concepts, active question, $\theta$) ke saath reply deta hai!
