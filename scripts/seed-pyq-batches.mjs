import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const batchesDir = path.resolve(process.cwd(), "./db/pyq-batches");
const taxonomyPath = path.join(batchesDir, "gate-cs-taxonomy.json");

if (!fs.existsSync(dbPath)) {
  console.error(`[seed-pyq] Database not found at ${dbPath}`);
  process.exit(1);
}
if (!fs.existsSync(batchesDir) || !fs.existsSync(taxonomyPath)) {
  console.log("[seed-pyq] No db/pyq-batches directory or taxonomy snapshot found; skipping.");
  process.exit(0);
}

function difficultyToB(difficulty) {
  if (difficulty === "easy") return -1.1;
  if (difficulty === "hard") return 1.25;
  return 0.0;
}

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 5000;");

const gateExam = db.prepare("SELECT id FROM exams WHERE slug = 'gate-cs'").get();
if (!gateExam) {
  console.log("[seed-pyq] gate-cs exam not seeded yet; skipping.");
  db.close();
  process.exit(0);
}

const taxonomyRows = JSON.parse(fs.readFileSync(taxonomyPath, "utf8"));
const byOldConceptId = new Map();

// Ensure all GATE CS subjects/topics/concepts required by Batch 1-5 exist idempotently (by slug)
const insertSubject = db.prepare(
  "INSERT OR IGNORE INTO subjects (exam_id, slug, name, description, sort_order) VALUES (?, ?, ?, ?, ?)"
);
const findSubject = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = ?");
const insertTopic = db.prepare(
  "INSERT OR IGNORE INTO topics (subject_id, slug, name, description, weightage_hint, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
);
const findTopic = db.prepare("SELECT id FROM topics WHERE subject_id = ? AND slug = ?");
const insertConcept = db.prepare(
  "INSERT OR IGNORE INTO concepts (topic_id, slug, name, summary, formula_notes, difficulty_level) VALUES (?, ?, ?, ?, ?, ?)"
);
const findConcept = db.prepare("SELECT id FROM concepts WHERE topic_id = ? AND slug = ?");

let inserted = 0;
let skipped = 0;
let filesLoaded = 0;

db.exec("BEGIN IMMEDIATE;");
try {
  for (const row of taxonomyRows) {
    insertSubject.run(gateExam.id, row.s_slug, row.s_name, row.s_desc ?? "", row.s_so ?? 0);
    const sRow = findSubject.get(gateExam.id, row.s_slug);
    insertTopic.run(sRow.id, row.t_slug, row.t_name, row.t_desc ?? "", row.t_wh ?? 1.0, row.t_so ?? 0);
    const tRow = findTopic.get(sRow.id, row.t_slug);
    insertConcept.run(tRow.id, row.c_slug, row.c_name, row.c_summary ?? "", row.c_formula ?? "", row.c_diff ?? 2);
    const cRow = findConcept.get(tRow.id, row.c_slug);
    byOldConceptId.set(row.cid, {
      examId: gateExam.id,
      subjectId: sRow.id,
      topicId: tRow.id,
      conceptId: cRow.id,
    });
  }

  const insertQuestion = db.prepare(`
    INSERT INTO questions (
      exam_id, subject_id, topic_id, concept_id,
      source_type, source_note, source_url, verification_status,
      year, shift, question_type, difficulty, difficulty_b,
      marks, negative_marks, stem, options_json, correct_answer_json,
      explanation, pattern_tag, tags_json, external_key, created_by
    ) VALUES (?, ?, ?, ?, 'pyq', ?, ?, 'verified_official', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
    ON CONFLICT(external_key) DO NOTHING
  `);

  const batchFiles = fs
    .readdirSync(batchesDir)
    .filter((f) => f.endsWith(".json") && f !== "gate-cs-taxonomy.json" && f.includes("-batch") && !f.includes("-batch-ng"))
    .sort();

  for (const file of batchFiles) {
    const batch = JSON.parse(fs.readFileSync(path.join(batchesDir, file), "utf8"));
    // Strictly load ONLY explicitly approved & imported batches
    if (batch?.imported !== true || !Array.isArray(batch?.questions)) continue;
    filesLoaded++;
    for (const q of batch.questions) {
      if (!q.externalKey || q.sourceType !== "pyq" || !String(q.sourceUrl || "").startsWith("https://")) {
        throw new Error(`Refusing invalid PYQ entry in ${file}: ${q.externalKey ?? "(missing key)"}`);
      }
      const mapped = byOldConceptId.get(q.conceptId);
      if (!mapped) {
        throw new Error(`Unmapped conceptId ${q.conceptId} in ${file} (${q.externalKey})`);
      }
      const res = insertQuestion.run(
        mapped.examId,
        mapped.subjectId,
        mapped.topicId,
        mapped.conceptId,
        q.sourceNote ?? "",
        q.sourceUrl,
        q.year ?? null,
        q.shift ?? "",
        q.questionType,
        q.difficulty,
        difficultyToB(q.difficulty),
        q.marks,
        q.negativeMarks,
        q.stem,
        JSON.stringify(q.options ?? []),
        JSON.stringify(q.correctAnswer),
        q.explanation ?? "",
        q.patternTag ?? "Conceptual",
        JSON.stringify(q.tags ?? []),
        q.externalKey
      );
      if (res.changes > 0) inserted++;
      else skipped++;
    }
  }

  db.exec("COMMIT;");
} catch (err) {
  try { db.exec("ROLLBACK;"); } catch { /* already rolled back */ }
  db.close();
  console.error("[seed-pyq] Failed:", err);
  process.exit(1);
}

const totalVerified = db.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'verified_official'").get().c;
const totalQ = db.prepare("SELECT COUNT(*) AS c FROM questions").get().c;
const totalFts = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get().c;
db.close();
console.log(`[seed-pyq] Loaded ${filesLoaded} approved batch file(s): inserted=${inserted}, skipped=${skipped}, verified=${totalVerified}, total=${totalQ} (FTS=${totalFts}).`);
