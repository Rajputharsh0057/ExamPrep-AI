# ExamPrep AI — Real User Testing & Security Checklist

Use this checklist to verify ExamPrep AI locally (SQLite), after migrating to Neon PostgreSQL, and on Render.

> **Test Data Rule:** Automated tests always run against a temporary copy of `data/examprep.db` using synthetic accounts (`alice.test@example.com`, `bob.test@example.com`, `admin.test@example.com`). Real student records are never modified or exposed.

---

## Automated Tests (`npm test`)

Run locally with:
```bash
npm test
```

| # | Area | Verified By | Status |
| --- | --- | --- | --- |
| 1 | New user registration & hashed session creation | `tests/security-and-flows.test.ts` | Automated |
| 2 | Login & logout (session token invalidation) | `tests/security-and-flows.test.ts` | Automated |
| 3 | Duplicate email validation (case-insensitive) | `tests/security-and-flows.test.ts` | Automated |
| 4 | Password security (`scrypt`, unique salts, wrong password rejected) | `tests/auth` + `tests/security-and-flows.test.ts` | Automated |
| 5 | Multi-user data isolation (bookmarks, notes, tests, revision, tutor threads, analytics) | `tests/security-and-flows.test.ts` | Automated |
| 6 | PYQ search & filtering (FTS5, metadata, exam, subject, topic, year, difficulty, source, verification status) | `tests/search.test.ts` + `tests/security-and-flows.test.ts` | Automated |
| 7 | Official PYQ source integrity (`ORIGINAL SOURCE` https:// links, no sample labeled as PYQ, strict Zod schema for `pyq`) | `tests/security-and-flows.test.ts` | Automated |
| 8 | Question bookmarks (per-user toggle & filtering) | `tests/security-and-flows.test.ts` | Automated |
| 9 | Mock test / timed PYQ submission (scoring, negative marking, cross-user block, auto revision enqueue) | `tests/security-and-flows.test.ts` | Automated |
| 10 | AI Tutor honest unconfigured behavior (throws `AiNotConfiguredError`, zero fake responses) | `tests/security-and-flows.test.ts` | Automated |
| 11 | Analytics computed per-user from real DB records | `tests/security-and-flows.test.ts` | Automated |
| 12 | Database persistence across close & reopen | `tests/security-and-flows.test.ts` | Automated |
| 13 | Admin role integrity & SQL injection parameterization | `tests/search.test.ts` + `tests/security-and-flows.test.ts` | Automated |

---

## Manual End-to-End Verification Checklist (Live Browser / Render / Post-Neon)

- [ ] **Registration & Auth UI:** Open `/register`, create a test student account, refresh, log out, log back in at `/login`, confirm session persists across reload.
- [ ] **Duplicate Signup:** Re-submit the same email in uppercase → confirm HTTP `409` friendly error.
- [ ] **Multi-User Isolation in Browser:** Open a second incognito window with User B; verify User A's notes, bookmarks, mock tests, revision cards, tutor threads, and analytics never appear.
- [ ] **Authentic PYQ Section (`/pyq`):**
  - [ ] Confirm **GATE CSE** archive links open `https://gate2026.iitg.ac.in/download.html` and `https://gate2026.iitg.ac.in/`.
  - [ ] Confirm **JEE Main** archive links open `https://jeemain.nta.nic.in/document-category/archive/` and `https://jeemain.nta.nic.in/`.
  - [ ] Confirm live counter shows `Verified PYQs: 0` (no fabricated PYQs) and `Sample Questions: 56`.
  - [ ] Test Exam chips (`GATE CSE`, `JEE Main`), Subject, Topic, Year, Difficulty, Source, Verification Status, and `Clear filters`.
  - [ ] Launch a **Timed Test** using active filters → answer, mark for review, refresh mid-test, submit, verify negative marking & results.
- [ ] **Admin Access Control:** As a student account, visit `/admin` → confirm `403 Access Denied`; call `GET /api/admin/users` → confirm HTTP `403`.
- [ ] **Live Gemini AI Tutor:** With `GEMINI_API_KEY` set, ask a question and a follow-up in `/tutor` and click `Explain My Mistake` on a wrong answer → verify Markdown + KaTeX render cleanly.
- [ ] **API Security:** Test `DELETE /api/notes/abc`, `DELETE /api/tutor/threads/abc`, `DELETE /api/admin/concepts/edges/abc` → confirm HTTP `400` (not `500`); verify unauthenticated `/api/analytics` returns HTTP `401`.
- [ ] **Neon Persistence (Only After Approved Migration):** Restart Render service and verify newly created users, notes, bookmarks, mock tests, and tutor chats survive restart.
- [ ] **No Secrets Exposed:** Verify browser DevTools / client JS never contains `GEMINI_API_KEY`, `DATABASE_URL`, or passwords.
