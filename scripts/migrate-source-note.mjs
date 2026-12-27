import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");

const cols = db.prepare("PRAGMA table_info(questions)").all().map((c) => c.name);
if (!cols.includes("source_note")) {
  db.exec("ALTER TABLE questions ADD COLUMN source_note TEXT NOT NULL DEFAULT '';");
  console.log("[migrate] Added source_note column to questions.");
} else {
  console.log("[migrate] source_note column already exists.");
}

const upd = db
  .prepare("UPDATE questions SET source_note = ? WHERE source_type = 'sample' AND source_note = ''")
  .run("ExamPrep AI starter sample question — NOT an official past exam paper.");

console.log("[migrate] Updated sample source_note rows:", upd.changes);
console.log("[migrate] Preserved records:", {
  users: db.prepare("SELECT COUNT(*) AS c FROM users").get().c,
  attempts: db.prepare("SELECT COUNT(*) AS c FROM question_attempts").get().c,
  tests: db.prepare("SELECT COUNT(*) AS c FROM test_sessions").get().c,
  revision_cards: db.prepare("SELECT COUNT(*) AS c FROM revision_cards").get().c,
});
db.close();
