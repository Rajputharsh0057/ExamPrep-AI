# Database Guide (Hinglish — Beginner Friendly)

Is guide mein samjho ki **ExamPrep AI** ka relational database schema kaise design kiya gaya hai, SQLite vs PostgreSQL ka scene kya hai, aur tables ek doosre se kaise judi hain!

## 1. Current Local DB vs PostgreSQL Status (Honest Explanation)
- **Abhi local machine par (`http://localhost:3000`)**: PostgreSQL (`psql`) ya Docker install nahi hai aur `DATABASE_URL` configured nahi hai. Isliye local zero-config development & real ACID testing ke liye **Node 24 ka built-in `node:sqlite` (`data/examprep.db`)** chal raha hai — yeh REAL SQL database hai (WAL mode, Foreign Keys, Transactions, FTS5 full-text search!).
- **PostgreSQL / Supabase / Prisma ke liye ready**:
  - [prisma/schema.prisma](file:///C:/Users/User/.gemini/antigravity/scratch/examprep-ai/prisma/schema.prisma) — Complete Prisma schema (Supabase/Neon/RDS PostgreSQL ke liye).
  - [db/schema.postgres.sql](file:///C:/Users/User/.gemini/antigravity/scratch/examprep-ai/db/schema.postgres.sql) — Raw PostgreSQL SQL migration file (`BIGSERIAL`, `JSONB`, `tsvector` GIN full-text search).
  - Jab aap apna Supabase/PostgreSQL `DATABASE_URL` de doge, hum live DB Postgres par switch kar sakte hain!

## 2. Main Tables Aur Unka Relationship

```text
exams (9 exams: NDA, CDS, UPSC, GATE, SSC, IBPS PO, RRB NTPC, JEE, NEET)
  └── subjects (exam_id -> exams.id)
        └── topics (subject_id -> subjects.id)
              └── concepts (topic_id -> topics.id)
                    ├── concept_edges (prerequisite_id -> concepts.id, concept_id -> concepts.id)
                    └── questions (exam_id, subject_id, topic_id, concept_id, source_type: sample|pyq|practice)
                          └── questions_fts (FTS5 Virtual Table for fast search!)

users (role: student|admin, password_hash: scrypt)
  ├── sessions (token_hash SHA-256, expires_at)
  ├── question_attempts (is_correct, marks_awarded, time_spent, theta_after, error_category)
  ├── bookmarks (user_id + question_id composite PK)
  ├── concept_mastery (mastery_score 0..1, attempts_count, avg_time)
  ├── student_ability (scope: overall|exam|subject, theta -3..+3)
  ├── test_sessions (timer ends_at, score, max_score, accuracy, tab_switches)
  │     └── test_items (position, status, selected_answer_json, is_correct)
  ├── revision_cards (SM-2: ease_factor, interval_days, repetitions, lapses, due_at)
  │     └── revision_logs (audit history of every review)
  ├── tutor_threads → tutor_messages (live Gemini chat history)
  ├── user_notes (personal study notes)
  ├── notifications (unread alerts)
  ├── study_sessions (Pomodoro focus timer logs)
  └── study_events (56-day consistency heatmap events)

exam_papers (uploaded real PDF papers per exam)
```

## 3. Sample Question vs Official PYQ Policy
- `questions.source_type` sirf 3 values accept karta hai: `'sample' | 'pyq' | 'practice'`.
- Starter seeded sabhi **56 questions** honestly `source_type = 'sample'` hain taaki koi bhi fabricated question kabhi official PYQ na dikhe!
- Admin jab real official past paper add/import kare tab `sourceType: "pyq"` set karta hai → UI par green **Official PYQ** badge aata hai!

## 4. Database Operations Commands
```powershell
# Schema initialize / update karna
npm run db:init

# Starter exams seed karna (JEE, GATE, NEET)
npm run db:seed

# Extra 6 exams seed karna (NDA, CDS, UPSC, SSC, IBPS PO, RRB NTPC)
node scripts/seed-extra-exams.mjs

# Apne registered email ko Admin banana
node scripts/promote-admin.mjs your-email@example.com
```

## 5. Prisma + Supabase PostgreSQL Switch Kaise Kare?
1. Supabase par free project banao → Project Settings → Database → **Connection string (URI)** copy karo.
2. `.env.local` mein add karo: `DATABASE_URL="postgresql://..."`
3. Run karo:
   ```powershell
   npm install prisma @prisma/client
   npx prisma db push
   ```
   (Ya directly SQL Editor mein `db/schema.postgres.sql` paste karke run kar do!)
