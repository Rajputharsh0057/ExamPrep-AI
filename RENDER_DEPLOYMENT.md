# Render Deployment Guide — ExamPrep AI

This guide prepares **ExamPrep AI** for production deployment on **Render** using **Docker + Persistent Disk + SQLite (WAL + FTS5)**.

> **Important:** Nothing has been deployed automatically. Follow these steps when you are ready to go live.

---

## 1. Architecture Summary on Render

- **Runtime:** Docker (`Dockerfile`, base image `node:24-alpine`, Next.js `output: "standalone"`).
- **Persistent Disk:** Mounted at **`/app/data`** (`sizeGB: 1` starter; grow anytime in Render Dashboard).
  - SQLite database file: **`/app/data/examprep.db`** (plus `-wal` / `-shm` files).
  - Uploaded PDF papers: **`/app/data/papers/`** (automatically derived from `DATABASE_PATH`).
- **Single Instance Only:** Because SQLite is a single-writer database, keep the web service at **1 instance** (do **not** enable horizontal autoscaling). To scale horizontally later, migrate to PostgreSQL using `prisma/schema.prisma` / `db/schema.postgres.sql`.
- **Safe Startup Orchestrator (`scripts/render-start.mjs`):** On every boot/redeploy it:
  1. Ensures `/app/data` and `/app/data/papers` exist.
  2. Runs `scripts/init-db.mjs` (applies full schema on a brand-new disk, or non-destructive additive migrations on an existing disk — **never** drops user data).
  3. Runs `scripts/seed.mjs` and `scripts/seed-extra-exams.mjs` idempotently (keeps all **9 exams** and **56 starter questions** labeled `source_type = 'sample'`, without ever downgrading `verified_official` PYQs).
  4. Runs `scripts/seed-pyq-batches.mjs` idempotently (`INSERT ... ON CONFLICT(external_key) DO NOTHING`) to load all approved `imported: true` official GATE CSE PYQ batches (**392** questions across 2021–2025 → **448 total** on a fresh disk).
  5. Populates honest `source_note` on any sample question missing it, and rebuilds `questions_fts` only if outdated or out of sync.
  6. Starts `node server.js` and forwards `SIGTERM`/`SIGINT` cleanly.
- **Backups & Recovery:** Use `npm run db:backup` (runs `scripts/backup-db.mjs --verify-restore` via `VACUUM INTO` and verifies restoring into an isolated temp copy without touching the live database).
- **Health Check:** `GET /api/health` (verifies SQLite connectivity, schema version `1.1.0`, counts, and whether `GEMINI_API_KEY` is configured).
- **Secret Protection:** `.dockerignore` blocks `.env*`, `data/`, `node_modules/`, `.next/`, and `.git/` so local secrets or local DB files are **never** copied into the Docker image.

---

## 2. Environment Variables Required on Render

Set these in **Render Dashboard → Environment** (or via `render.yaml` Blueprint):

| Variable | Value | Secret? | Notes |
|---|---|---|---|
| `NODE_ENV` | `production` | No | Set automatically in `render.yaml` |
| `NEXT_TELEMETRY_DISABLED` | `1` | No | Disables Next.js telemetry |
| `HOSTNAME` | `0.0.0.0` | No | Bind to all container interfaces |
| `PORT` | `3000` | No | Exposed port matching `Dockerfile` |
| `DATABASE_PATH` | `/app/data/examprep.db` | No | Must sit inside the persistent disk mount |
| `COOKIE_SECURE` | `true` | No | Forces `Secure; HttpOnly; SameSite=Lax` cookies over HTTPS |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | No | Active supported Gemini model |
| `GEMINI_API_KEY` | `<your real key>` | **YES** | Server-side only (`sync: false` in `render.yaml`). Obtain from Google AI Studio. |
| `APP_ORIGIN` | `https://your-service.onrender.com` | No | Exact HTTPS origin (no trailing slash) for strict CSRF checking |

> **Never** prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`, and **never** commit `.env.local` to Git.

---

## 3. Exact Step-by-Step Setup

### Option A — Deploy with Blueprint (`render.yaml`) *(Recommended)*
1. Push this repository to a **private or public GitHub/GitLab repo**.
   - Double-check before pushing: `git status` must **not** list `.env.local`, `data/*.db`, or `data/papers/`.
2. In Render Dashboard, click **New → Blueprint**.
3. Select your repository. Render reads `render.yaml` automatically (Docker service, `starter` plan, health check `/api/health`, persistent disk `examprep-data` mounted at `/app/data`).
4. When prompted for the two `sync: false` variables:
   - **`GEMINI_API_KEY`**: paste your real Gemini API key.
   - **`APP_ORIGIN`**: enter your service URL (e.g., `https://examprep-ai.onrender.com`). *(If Render assigns a slightly different URL on first deploy, update `APP_ORIGIN` right after first deploy and click **Save & Redeploy**.)*
5. Wait for the build and startup logs to show:
   - `[db:init] SQLite database ready at /app/data/examprep.db (...)`
   - `[seed-pyq] Loaded 9 approved batch file(s): ... verified=392, total=448 (FTS=448).`
   - `[start] FTS5 metadata index healthy (448/448).`
   - `[start] Launching ExamPrep AI standalone server: ...`
6. Open `https://<your-service>.onrender.com/api/health` and confirm:
   ```json
   {
     "status": "ok",
     "database": "sqlite",
     "schemaVersion": "1.1.0",
     "counts": { "exams": 9, "questions": 56, "concepts": 50 },
     "aiTutor": { "configured": true, "model": "gemini-3.5-flash-lite" }
   }
   ```

### Option B — Manual Web Service Setup
1. **New → Web Service → Docker** (connect repo).
2. Plan: **Starter** (required for persistent disks).
3. Health Check Path: `/api/health`.
4. **Disks → Add Disk**:
   - Name: `examprep-data`
   - Mount Path: `/app/data`
   - Size: `1 GB` (can be increased later)
5. Add every environment variable from the table in Section 2.
6. Deploy and verify `https://<your-service>.onrender.com/api/health`.

---

## 4. Creating an Admin Account (Intentional, Post-Deploy)

No hardcoded admin account or password exists in the codebase. After deployment:
1. Register a **dedicated admin email** via `https://<your-service>.onrender.com/register`.
2. Open **Render Dashboard → Service → Shell**.
3. Run:
   ```bash
   node scripts/promote-admin.mjs your-dedicated-admin@example.com
   ```
4. Refresh the site — **Admin Studio** will appear in the sidebar for that account only. All other accounts stay strictly `student`.

---

## 5. Honest Content Disclosure
- On first boot, **all 56 starter questions** across NDA, CDS, UPSC Prelims, GATE CS, SSC CGL, IBPS PO, RRB NTPC, JEE Main, and NEET UG are seeded with `source_type = 'sample'` and clearly labeled **`Sample Question`** (*"ExamPrep AI starter sample question — NOT an official past exam paper."*).
- Upload verified official PYQ PDFs and questions via **Admin Studio** after promoting an admin account.

---

## 6. Post-Deploy Verification Checklist
- [ ] `GET /api/health` returns `status: "ok"`, `aiTutor.configured: true`, `exams: 9`, `questions: 56`
- [ ] Register a test student account → login → refresh → logout → re-login (confirm `Secure` cookie persists over HTTPS)
- [ ] Search `"Normalization"`, `"BCNF"`, `"Transactions"`, `"Subnetting"`, `"CPU Scheduling"` in Question Bank
- [ ] Start & submit a mock test → confirm `Insufficient comparison data` shows while `< 5` submitted tests
- [ ] Test AI Tutor & AI Mistake Explainer (live Gemini response + KaTeX math rendering)
- [ ] Redeploy once and verify the test user & mock test **survive** on `/app/data/examprep.db`

---

## 7. Backups
From **Render Shell**, create a safe live backup without stopping the server:
```bash
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('/app/data/examprep.db'); db.exec(\"VACUUM INTO '/app/data/backup-' + Date.now() + '.db'\"); db.close();"
```
Download periodically or enable Render persistent disk snapshots.
