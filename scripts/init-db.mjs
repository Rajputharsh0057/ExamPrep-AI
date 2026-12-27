import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SAMPLE_NOTE = "ExamPrep AI starter sample question — NOT an official past exam paper.";
const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const papersDir = path.join(path.dirname(dbPath), "papers");
const schemaPath = path.resolve(process.cwd(), "./db/schema.sql");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
fs.mkdirSync(papersDir, { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 5000;");

const hasQuestions = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'questions'")
  .get();

if (!hasQuestions) {
  // Fresh database: apply full v1.1 schema cleanly
  db.exec(fs.readFileSync(schemaPath, "utf8"));
} else {
  // Existing database: run ONLY non-destructive additive migrations (preserves all user data)
  const cols = db.prepare("PRAGMA table_info(questions)").all().map((c) => c.name);
  if (!cols.includes("source_note")) {
    db.exec("ALTER TABLE questions ADD COLUMN source_note TEXT NOT NULL DEFAULT '';");
    console.log("[db:init] Added missing column questions.source_note");
  }
  // Ensure any new v1.1 tables exist without modifying existing records
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      exam_id INTEGER REFERENCES exams(id) ON DELETE SET NULL,
      concept_id INTEGER REFERENCES concepts(id) ON DELETE SET NULL,
      question_id INTEGER REFERENCES questions(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_user_notes_user ON user_notes(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'info',
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, id DESC);

    CREATE TABLE IF NOT EXISTS study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      exam_id INTEGER REFERENCES exams(id) ON DELETE SET NULL,
      label TEXT NOT NULL DEFAULT 'Focus Session',
      duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
      mode TEXT NOT NULL DEFAULT 'focus' CHECK (mode IN ('focus', 'break')),
      completed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id, completed_at DESC);

    CREATE TABLE IF NOT EXISTS exam_papers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      year INTEGER,
      shift TEXT NOT NULL DEFAULT '',
      source_type TEXT NOT NULL DEFAULT 'official_pyq' CHECK (source_type IN ('sample_guide', 'official_pyq')),
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/pdf',
      size_bytes INTEGER NOT NULL DEFAULT 0,
      uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_exam_papers_exam ON exam_papers(exam_id, year DESC);
  `);
  db.prepare("UPDATE questions SET source_note = ? WHERE source_type = 'sample' AND source_note = ''").run(SAMPLE_NOTE);
}

const row = db.prepare("SELECT value FROM schema_meta WHERE key = 'version'").get();
db.close();
console.log(`[db:init] SQLite database ready at ${dbPath} (schema v${row?.value ?? "unknown"}, papersDir=${papersDir})`);
