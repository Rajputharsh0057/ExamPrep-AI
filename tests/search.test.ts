import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDb, resetDbForTests } from "../src/lib/db";
import { searchQuestions } from "../src/lib/search";
import { rebuildQuestionsFts } from "../scripts/rebuild-fts.mjs";

const ORIGINAL_DB_PATH = process.env.DATABASE_PATH;
let tmpDbPath = "";
let db: DatabaseSync;

before(() => {
  const src = path.resolve(process.cwd(), "data", "examprep.db");
  tmpDbPath = path.join(os.tmpdir(), `examprep-search-test-${Date.now()}.db`);
  // Use VACUUM INTO so WAL pages are included cleanly in an atomic snapshot (never mutates src)
  const srcDb = new DatabaseSync(src, { readOnly: true });
  srcDb.exec(`VACUUM INTO '${tmpDbPath.replace(/'/g, "''")}'`);
  srcDb.close();
  process.env.DATABASE_PATH = tmpDbPath;
  resetDbForTests();
  db = getDb();
  rebuildQuestionsFts(db);
});

after(() => {
  resetDbForTests();
  if (ORIGINAL_DB_PATH === undefined) delete process.env.DATABASE_PATH;
  else process.env.DATABASE_PATH = ORIGINAL_DB_PATH;
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(tmpDbPath + suffix); } catch {}
  }
});

describe("Question Bank FTS5 & Metadata Search", () => {
  it("keeps questions_fts perfectly synced 1:1 with questions", () => {
    const qCount = (db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number }).c;
    const ftsCount = (db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get() as { c: number }).c;
    const mismatch = (
      db.prepare("SELECT COUNT(*) AS c FROM questions q WHERE NOT EXISTS (SELECT 1 FROM questions_fts f WHERE f.rowid = q.id)").get() as { c: number }
    ).c;
    assert.equal(qCount, ftsCount);
    assert.equal(mismatch, 0);
  });

  it("finds required metadata terms: Normalization, BCNF, Transactions, Subnetting, CPU Scheduling", () => {
    for (const term of ["Normalization", "BCNF", "Transactions", "Subnetting", "CPU Scheduling"]) {
      const res = searchQuestions(db, { q: term, pageSize: 50 });
      assert.ok(res.total >= 1, `Expected >= 1 result for "${term}", got ${res.total}`);
    }

    const norm = searchQuestions(db, { q: "Normalization", pageSize: 50 });
    assert.ok(norm.questions.some((q) => String(q.concept_name).includes("Normalization (1NF–BCNF)")));

    const bcnf = searchQuestions(db, { q: "BCNF", pageSize: 50 });
    assert.ok(bcnf.questions.some((q) => String(q.concept_name).includes("BCNF")));

    const txn = searchQuestions(db, { q: "Transactions", pageSize: 50 });
    assert.ok(txn.questions.some((q) => String(q.concept_name).includes("Transactions")));

    const sub = searchQuestions(db, { q: "Subnetting", pageSize: 50 });
    assert.ok(sub.questions.some((q) => String(q.concept_name).includes("Subnetting")));

    const cpu = searchQuestions(db, { q: "CPU Scheduling", pageSize: 50 });
    assert.ok(cpu.questions.some((q) => String(q.concept_name).includes("CPU Scheduling")));
  });

  it("supports case-insensitive and partial/mid-word matching", () => {
    const lower = searchQuestions(db, { q: "normalization", pageSize: 50 });
    const upper = searchQuestions(db, { q: "NORMALIZATION", pageSize: 50 });
    assert.equal(lower.total, upper.total);
    assert.ok(lower.total >= 1);

    const partial = searchQuestions(db, { q: "normaliz", pageSize: 50 });
    assert.ok(partial.total >= 1, "Prefix partial match should succeed");

    const mid = searchQuestions(db, { q: "schedul", pageSize: 50 });
    assert.ok(mid.total >= 1, "Mid-word/partial match should succeed");

    const examName = searchQuestions(db, { q: "GATE", pageSize: 50 });
    assert.ok(examName.total >= 10, "Exam name search should match GATE CS questions");
  });

  it("combines search with exam, year, difficulty, source, and bookmark filters", () => {
    const gate = db.prepare("SELECT id FROM exams WHERE slug = 'gate-cs'").get() as { id: number };
    const jee = db.prepare("SELECT id FROM exams WHERE slug = 'jee-main'").get() as { id: number };

    const gateNorm = searchQuestions(db, { q: "Normalization", examId: gate.id, sourceType: "sample" });
    assert.ok(gateNorm.total >= 1);

    const wrongExam = searchQuestions(db, { q: "Normalization", examId: jee.id });
    assert.equal(wrongExam.total, 0);

    const bcnf2024 = searchQuestions(db, { q: "BCNF", examId: gate.id, year: 2024, difficulty: "medium" });
    assert.equal(bcnf2024.total, 1);

    const bcnf2021 = searchQuestions(db, { q: "BCNF", examId: gate.id, year: 2021 });
    assert.equal(bcnf2021.total, 1);

    const bcnf2019 = searchQuestions(db, { q: "BCNF", examId: gate.id, year: 2019 });
    assert.equal(bcnf2019.total, 0);

    const bmAnon = searchQuestions(db, { q: "Normalization", bookmarkedOnly: true, userId: null });
    assert.equal(bmAnon.total, 0);
  });

  it("restores all questions when search is cleared", () => {
    const filtered = searchQuestions(db, { q: "Subnetting", pageSize: 50 });
    const cleared = searchQuestions(db, { q: "", pageSize: 50 });
    assert.ok(cleared.total > filtered.total);
    assert.ok(cleared.total >= 56);
  });

  it("neutralizes SQL injection attempts safely", () => {
    const sqli = searchQuestions(db, { q: "' OR 1=1 --; DROP TABLE questions;", pageSize: 50 });
    assert.equal(sqli.total, 0);
    const intact = (db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number }).c;
    assert.ok(intact >= 56);
  });
});
