import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDb, resetDbForTests } from "../src/lib/db";
import { parseCsvRows, csvTextToQuestionInputs, SAMPLE_CSV_TEMPLATE } from "../src/lib/csv";
import { searchQuestions } from "../src/lib/search";

const ORIGINAL_DB_PATH = process.env.DATABASE_PATH;
let tmpDbPath = "";
let db: DatabaseSync;

before(() => {
  const src = path.resolve(process.cwd(), "data", "examprep.db");
  tmpDbPath = path.join(os.tmpdir(), `examprep-v2-test-${Date.now()}.db`);
  const srcDb = new DatabaseSync(src, { readOnly: true });
  srcDb.exec(`VACUUM INTO '${tmpDbPath.replace(/'/g, "''")}'`);
  srcDb.close();
  process.env.DATABASE_PATH = tmpDbPath;
  resetDbForTests();
  db = getDb();
});

after(() => {
  resetDbForTests();
  if (ORIGINAL_DB_PATH === undefined) delete process.env.DATABASE_PATH;
  else process.env.DATABASE_PATH = ORIGINAL_DB_PATH;
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(tmpDbPath + suffix); } catch {}
  }
});

describe("CSV Parser & Bulk Question Converter", () => {
  it("parses quoted commas, escaped quotes, and CRLF newlines", () => {
    const csv = 'stem,note\r\n"Find ""x"", if x + 2 = 5","simple, note"\r\nplain,ok\r\n';
    const rows = parseCsvRows(csv);
    assert.equal(rows.length, 3);
    assert.deepEqual(rows[1], ['Find "x", if x + 2 = 5', "simple, note"]);
    assert.deepEqual(rows[2], ["plain", "ok"]);
  });

  it("converts SAMPLE_CSV_TEMPLATE cleanly into MCQ input", () => {
    const parsed = csvTextToQuestionInputs(SAMPLE_CSV_TEMPLATE);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].questionType, "mcq");
    assert.equal(parsed[0].correctAnswer, 2);
    assert.deepEqual(parsed[0].options, ["50 m", "80 m", "100 m", "120 m"]);
    assert.equal(parsed[0].externalKey, "csv-demo-001");
  });

  it("converts MSQ and Numerical rows accurately", () => {
    const csv = [
      "examId,subjectId,topicId,conceptId,sourceType,questionType,difficulty,marks,negativeMarks,stem,options,correctAnswer,explanation",
      '2,5,9,23,sample,msq,hard,2,0,"Select valid statements","A|B|C|D","0;2","Both A and C hold."',
      '2,4,8,18,sample,numerical,medium,1,0,"Compute 6*7","","42","6 multiplied by 7 equals 42."',
    ].join("\n");
    const parsed = csvTextToQuestionInputs(csv);
    assert.equal(parsed.length, 2);
    assert.deepEqual(parsed[0].correctAnswer, [0, 2]);
    assert.equal(parsed[1].correctAnswer, 42);
    assert.deepEqual(parsed[1].options, []);
  });

  it("throws when a required CSV column is missing", () => {
    assert.throws(
      () => csvTextToQuestionInputs("examId,stem\n1,Hello"),
      /missing required column/i
    );
  });
});

describe("Advanced Search Sorting & Status Filters", () => {
  it("supports all safe sort allowlist options", () => {
    const oldest = searchQuestions(db, { sort: "oldest", pageSize: 5 });
    const latest = searchQuestions(db, { sort: "latest", pageSize: 5 });
    assert.ok(oldest.questions.length === 5);
    assert.ok(latest.questions.length === 5);
    assert.ok(Number(oldest.questions[0].id) < Number(latest.questions[0].id));

    const easyFirst = searchQuestions(db, { sort: "difficulty_asc", pageSize: 5 });
    const hardFirst = searchQuestions(db, { sort: "difficulty_desc", pageSize: 5 });
    assert.equal(easyFirst.questions[0].difficulty, "easy");
    assert.equal(hardFirst.questions[0].difficulty, "hard");

    const yrDesc = searchQuestions(db, { sort: "year_desc", pageSize: 5 });
    const yrAsc = searchQuestions(db, { sort: "year_asc", pageSize: 5 });
    assert.ok(yrDesc.questions.every((q) => q.year !== null));
    assert.ok(Number(yrDesc.questions[0].year) >= Number(yrDesc.questions[4].year));
    assert.ok(Number(yrAsc.questions[0].year) <= Number(yrAsc.questions[4].year));
  });

  it("handles attempted status filter safely for anonymous and real users", () => {
    const anon = searchQuestions(db, { status: "attempted", userId: null });
    assert.equal(anon.total, 0);

    const anyUser = db.prepare("SELECT user_id FROM question_attempts LIMIT 1").get() as { user_id: number } | undefined;
    if (anyUser) {
      const attempted = searchQuestions(db, { status: "attempted", userId: anyUser.user_id });
      const distinct = (
        db.prepare("SELECT COUNT(DISTINCT question_id) AS c FROM question_attempts WHERE user_id = ?").get(anyUser.user_id) as { c: number }
      ).c;
      assert.equal(attempted.total, distinct);
    }
  });
});

describe("Expanded Multi-Exam Question Bank Integrity", () => {
  it("contains 581 total questions with 392 verified PYQs and 189 sample questions", () => {
    const counts = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN verification_status = 'verified_official' THEN 1 ELSE 0 END) AS verified,
        SUM(CASE WHEN verification_status = 'sample_unverified' THEN 1 ELSE 0 END) AS sample,
        SUM(CASE WHEN verification_status = 'ai_practice' THEN 1 ELSE 0 END) AS ai_p,
        SUM(CASE WHEN LENGTH(TRIM(explanation)) = 0 THEN 1 ELSE 0 END) AS missing_exp,
        SUM(CASE WHEN verification_status = 'verified_official' AND LENGTH(TRIM(source_url)) = 0 THEN 1 ELSE 0 END) AS missing_url
      FROM questions
    `).get() as Record<string, number>;

    assert.equal(counts.total, 581);
    assert.equal(counts.verified, 392);
    assert.equal(counts.sample, 189);
    assert.equal(counts.ai_p, 0);
    assert.equal(counts.missing_exp, 0);
    assert.equal(counts.missing_url, 0);
  });

  it("has at least 16 questions in every one of the 9 exams and 0 duplicate stems", () => {
    const perExam = db.prepare(`
      SELECT e.short_name, COUNT(q.id) AS total
      FROM exams e LEFT JOIN questions q ON q.exam_id = e.id
      GROUP BY e.id
    `).all() as Array<{ short_name: string; total: number }>;

    assert.equal(perExam.length, 9);
    for (const row of perExam) {
      assert.ok(row.total >= 16, `${row.short_name} should have >= 16 questions, got ${row.total}`);
    }

    const dups = db.prepare(`
      SELECT COUNT(*) AS c FROM (
        SELECT LOWER(TRIM(stem)) AS s FROM questions GROUP BY s HAVING COUNT(*) > 1
      )
    `).get() as { c: number };
    assert.equal(dups.c, 0);
  });
});
