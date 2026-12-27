import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");

const integrity = db.prepare("PRAGMA integrity_check").all();
const fkErrors = db.prepare("PRAGMA foreign_key_check").all();
const counts = {
  schemaVersion: db.prepare("SELECT value FROM schema_meta WHERE key = 'version'").get()?.value,
  tables: db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().length,
  users: db.prepare("SELECT COUNT(*) c FROM users").get().c,
  sessions: db.prepare("SELECT COUNT(*) c FROM sessions").get().c,
  exams: db.prepare("SELECT COUNT(*) c FROM exams").get().c,
  subjects: db.prepare("SELECT COUNT(*) c FROM subjects").get().c,
  topics: db.prepare("SELECT COUNT(*) c FROM topics").get().c,
  concepts: db.prepare("SELECT COUNT(*) c FROM concepts").get().c,
  concept_edges: db.prepare("SELECT COUNT(*) c FROM concept_edges").get().c,
  questions: db.prepare("SELECT COUNT(*) c FROM questions").get().c,
  questions_fts: db.prepare("SELECT COUNT(*) c FROM questions_fts").get().c,
  attempts: db.prepare("SELECT COUNT(*) c FROM question_attempts").get().c,
  test_sessions: db.prepare("SELECT COUNT(*) c FROM test_sessions").get().c,
  test_items: db.prepare("SELECT COUNT(*) c FROM test_items").get().c,
  bookmarks: db.prepare("SELECT COUNT(*) c FROM bookmarks").get().c,
  notes: db.prepare("SELECT COUNT(*) c FROM user_notes").get().c,
  revision_cards: db.prepare("SELECT COUNT(*) c FROM revision_cards").get().c,
  study_sessions: db.prepare("SELECT COUNT(*) c FROM study_sessions").get().c,
  exam_papers: db.prepare("SELECT COUNT(*) c FROM exam_papers").get().c,
  tutor_threads: db.prepare("SELECT COUNT(*) c FROM tutor_threads").get().c,
  tutor_messages: db.prepare("SELECT COUNT(*) c FROM tutor_messages").get().c,
};

const sourceBreakdown = db.prepare("SELECT source_type, COUNT(*) c FROM questions GROUP BY source_type").all();
const missingSourceNotes = db.prepare("SELECT COUNT(*) c FROM questions WHERE source_type = 'sample' AND source_note = ''").get().c;
const orphanItems = db.prepare("SELECT COUNT(*) c FROM test_items ti LEFT JOIN test_sessions ts ON ts.id = ti.test_session_id WHERE ts.id IS NULL").get().c;
const orphanAttempts = db.prepare("SELECT COUNT(*) c FROM question_attempts qa LEFT JOIN questions q ON q.id = qa.question_id WHERE q.id IS NULL").get().c;
const orphanEdges = db.prepare("SELECT COUNT(*) c FROM concept_edges ce LEFT JOIN concepts c1 ON c1.id = ce.prerequisite_id LEFT JOIN concepts c2 ON c2.id = ce.concept_id WHERE c1.id IS NULL OR c2.id IS NULL").get().c;
const outOfBoundsMastery = db.prepare("SELECT COUNT(*) c FROM concept_mastery WHERE mastery_score < 0 OR mastery_score > 1").get().c;
const outOfBoundsTheta = db.prepare("SELECT COUNT(*) c FROM student_ability WHERE theta < -3 OR theta > 3").get().c;

// Check .next/static for any accidental secret key leak
let secretLeakCount = 0;
const envTxt = fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "";
const keyMatch = envTxt.match(/^GEMINI_API_KEY=(.+)$/m);
const secretVal = keyMatch ? keyMatch[1].trim() : "";
if (secretVal.length > 10 && fs.existsSync(".next/static")) {
  const walk = (d) => {
    const out = [];
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) out.push(...walk(p));
      else if (/\.(js|css|map|json)$/.test(e.name)) out.push(p);
    }
    return out;
  };
  for (const f of walk(".next/static")) {
    if (fs.readFileSync(f, "utf8").includes(secretVal)) secretLeakCount++;
  }
}

db.close();
console.log(JSON.stringify({
  integrity,
  fkErrors,
  counts,
  sourceBreakdown,
  missingSourceNotes,
  orphanItems,
  orphanAttempts,
  orphanEdges,
  outOfBoundsMastery,
  outOfBoundsTheta,
  geminiKeyInClientBundle: secretLeakCount,
}, null, 2));
