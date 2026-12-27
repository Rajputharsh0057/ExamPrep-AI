import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDatabasePath } from "./env";

type GlobalWithDb = typeof globalThis & {
  __examprepDb?: DatabaseSync;
  __examprepDbPath?: string;
};

const g = globalThis as GlobalWithDb;

function ensureSchema(db: DatabaseSync): void {
  const schemaPath = path.resolve(process.cwd(), "db", "schema.sql");
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Database schema file not found at ${schemaPath}`);
  }
  const hasMeta = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'schema_meta'")
    .get();
  const hasNotes = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'user_notes'")
    .get();
  if (!hasMeta || !hasNotes) {
    db.exec(fs.readFileSync(schemaPath, "utf8"));
  } else {
    db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  }

  // Non-destructive additive column migration for source_note (preserves all existing records)
  const cols = db.prepare("PRAGMA table_info(questions)").all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === "source_note")) {
    db.exec("ALTER TABLE questions ADD COLUMN source_note TEXT NOT NULL DEFAULT '';");
    db.prepare(
      "UPDATE questions SET source_note = ? WHERE source_type = 'sample' AND source_note = ''"
    ).run("ExamPrep AI starter sample question — NOT an official past exam paper.");
  }

  // Non-destructive FTS5 upgrade: ensure metadata columns (concept_name, topic_name, subject_name, exam_name, year_text) are indexed
  const ftsCols = db.prepare("PRAGMA table_info(questions_fts)").all() as Array<{ name: string }>;
  const hasMetadataFts = ftsCols.some((c) => c.name === "concept_name") && ftsCols.some((c) => c.name === "topic_name");
  const qCountRow = db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number };
  const ftsCountRow = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get() as { c: number };
  if (!hasMetadataFts || qCountRow.c !== ftsCountRow.c) {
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
        stem, explanation, pattern_tag, tags_json,
        concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note,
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
        UPDATE questions_fts SET concept_name = new.name WHERE rowid IN (SELECT id FROM questions WHERE concept_id = new.id);
      END;

      CREATE TRIGGER topics_au_fts AFTER UPDATE OF name ON topics BEGIN
        UPDATE questions_fts SET topic_name = new.name WHERE rowid IN (SELECT id FROM questions WHERE topic_id = new.id);
      END;

      CREATE TRIGGER subjects_au_fts AFTER UPDATE OF name ON subjects BEGIN
        UPDATE questions_fts SET subject_name = new.name WHERE rowid IN (SELECT id FROM questions WHERE subject_id = new.id);
      END;

      CREATE TRIGGER exams_au_fts AFTER UPDATE OF name, short_name ON exams BEGIN
        UPDATE questions_fts SET exam_name = new.name || ' ' || new.short_name WHERE rowid IN (SELECT id FROM questions WHERE exam_id = new.id);
      END;
    `);
  }
}

export function getDb(): DatabaseSync {
  const resolved = path.resolve(process.cwd(), getDatabasePath());
  if (g.__examprepDb && g.__examprepDbPath === resolved) {
    return g.__examprepDb;
  }
  if (g.__examprepDb) {
    try {
      g.__examprepDb.close();
    } catch {
      // ignore
    }
  }
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  ensureSchema(db);
  g.__examprepDb = db;
  g.__examprepDbPath = resolved;
  return db;
}

export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}

export function resetDbForTests(): void {
  if (g.__examprepDb) {
    try {
      g.__examprepDb.close();
    } catch {
      // ignore
    }
  }
  g.__examprepDb = undefined;
  g.__examprepDbPath = undefined;
}
