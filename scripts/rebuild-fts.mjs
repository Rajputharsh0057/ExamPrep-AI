import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export function rebuildQuestionsFts(db) {
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`
      DROP TRIGGER IF EXISTS questions_ai;
      DROP TRIGGER IF EXISTS questions_ad;
      DROP TRIGGER IF EXISTS questions_au;
      DROP TRIGGER IF EXISTS concepts_au_fts;
      DROP TRIGGER IF EXISTS topics_au_fts;
      DROP TRIGGER IF EXISTS subjects_au_fts;
      DROP TRIGGER IF EXISTS exams_au_fts;
      DROP TABLE IF EXISTS questions_fts;

      CREATE VIRTUAL TABLE questions_fts USING fts5(
        stem,
        explanation,
        pattern_tag,
        tags_json,
        concept_name,
        topic_name,
        subject_name,
        exam_name,
        year_text,
        shift,
        source_note,
        tokenize='unicode61 remove_diacritics 2'
      );

      INSERT INTO questions_fts(
        rowid, stem, explanation, pattern_tag, tags_json,
        concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note
      )
      SELECT
        q.id, q.stem, q.explanation, q.pattern_tag, q.tags_json,
        c.name, t.name, s.name, e.name || ' ' || e.short_name, COALESCE(CAST(q.year AS TEXT), ''), q.shift, q.source_note
      FROM questions q
      JOIN concepts c ON c.id = q.concept_id
      JOIN topics t ON t.id = q.topic_id
      JOIN subjects s ON s.id = q.subject_id
      JOIN exams e ON e.id = q.exam_id;

      CREATE TRIGGER questions_ai AFTER INSERT ON questions BEGIN
        INSERT INTO questions_fts(
          rowid, stem, explanation, pattern_tag, tags_json,
          concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note
        )
        SELECT
          new.id, new.stem, new.explanation, new.pattern_tag, new.tags_json,
          c.name, t.name, s.name, e.name || ' ' || e.short_name, COALESCE(CAST(new.year AS TEXT), ''), new.shift, new.source_note
        FROM concepts c
        JOIN topics t ON t.id = new.topic_id
        JOIN subjects s ON s.id = new.subject_id
        JOIN exams e ON e.id = new.exam_id
        WHERE c.id = new.concept_id;
      END;

      CREATE TRIGGER questions_ad AFTER DELETE ON questions BEGIN
        DELETE FROM questions_fts WHERE rowid = old.id;
      END;

      CREATE TRIGGER questions_au AFTER UPDATE ON questions BEGIN
        DELETE FROM questions_fts WHERE rowid = old.id;
        INSERT INTO questions_fts(
          rowid, stem, explanation, pattern_tag, tags_json,
          concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note
        )
        SELECT
          new.id, new.stem, new.explanation, new.pattern_tag, new.tags_json,
          c.name, t.name, s.name, e.name || ' ' || e.short_name, COALESCE(CAST(new.year AS TEXT), ''), new.shift, new.source_note
        FROM concepts c
        JOIN topics t ON t.id = new.topic_id
        JOIN subjects s ON s.id = new.subject_id
        JOIN exams e ON e.id = new.exam_id
        WHERE c.id = new.concept_id;
      END;

      CREATE TRIGGER concepts_au_fts AFTER UPDATE OF name ON concepts BEGIN
        UPDATE questions_fts SET concept_name = new.name
        WHERE rowid IN (SELECT id FROM questions WHERE concept_id = new.id);
      END;

      CREATE TRIGGER topics_au_fts AFTER UPDATE OF name ON topics BEGIN
        UPDATE questions_fts SET topic_name = new.name
        WHERE rowid IN (SELECT id FROM questions WHERE topic_id = new.id);
      END;

      CREATE TRIGGER subjects_au_fts AFTER UPDATE OF name ON subjects BEGIN
        UPDATE questions_fts SET subject_name = new.name
        WHERE rowid IN (SELECT id FROM questions WHERE subject_id = new.id);
      END;

      CREATE TRIGGER exams_au_fts AFTER UPDATE OF name, short_name ON exams BEGIN
        UPDATE questions_fts SET exam_name = new.name || ' ' || new.short_name
        WHERE rowid IN (SELECT id FROM questions WHERE exam_id = new.id);
      END;
    `);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// Run directly as CLI script
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isMain) {
  const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  rebuildQuestionsFts(db);
  const qCount = db.prepare("SELECT COUNT(*) AS c FROM questions").get().c;
  const ftsCount = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get().c;
  const mismatch = db.prepare("SELECT COUNT(*) AS c FROM questions q WHERE NOT EXISTS (SELECT 1 FROM questions_fts f WHERE f.rowid = q.id)").get().c;
  const cols = db.prepare("PRAGMA table_info(questions_fts)").all().map((c) => c.name);
  db.close();
  console.log("[rebuild-fts] Complete:", { qCount, ftsCount, mismatch, columns: cols });
}
