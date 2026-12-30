import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDb, resetDbForTests } from "../src/lib/db";
import {
  createSession,
  destroySessionByToken,
  getUserBySessionToken,
  hashPassword,
  verifyPassword,
} from "../src/lib/auth";
import { recordQuestionAttempt } from "../src/lib/practice";
import { finalizeTestSession } from "../src/lib/tests";
import { searchQuestions } from "../src/lib/search";
import { createQuestionSchema, createTestSchema } from "../src/lib/validation";
import { AiNotConfiguredError, generateTutorReply } from "../src/lib/ai";

const ORIGINAL_DB_PATH = process.env.DATABASE_PATH;
const ORIGINAL_GEMINI_KEY = process.env.GEMINI_API_KEY;
let tmpDbPath = "";

let aliceId = 0;
let bobId = 0;
let adminId = 0;
let gateId = 0;
let jeeId = 0;

before(() => {
  const src = path.resolve(process.cwd(), "data", "examprep.db");
  tmpDbPath = path.join(os.tmpdir(), `examprep-sec-test-${Date.now()}.db`);
  const srcDb = new DatabaseSync(src, { readOnly: true });
  srcDb.exec(`VACUUM INTO '${tmpDbPath.replace(/'/g, "''")}'`);
  srcDb.close();

  process.env.DATABASE_PATH = tmpDbPath;
  resetDbForTests();

  const db = getDb(); // Runs non-destructive additive schema upgrades + official_pyq_sources seed
  gateId = (db.prepare("SELECT id FROM exams WHERE slug = 'gate-cs'").get() as { id: number }).id;
  jeeId = (db.prepare("SELECT id FROM exams WHERE slug = 'jee-main'").get() as { id: number }).id;
});

after(() => {
  resetDbForTests();
  if (ORIGINAL_DB_PATH === undefined) delete process.env.DATABASE_PATH;
  else process.env.DATABASE_PATH = ORIGINAL_DB_PATH;
  if (ORIGINAL_GEMINI_KEY === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = ORIGINAL_GEMINI_KEY;

  for (const suffix of ["", "-wal", "-shm"]) {
    try {
      fs.unlinkSync(tmpDbPath + suffix);
    } catch {
      // ignore cleanup errors
    }
  }
});

describe("1. Auth, Duplicate Email, Password Security & Sessions", () => {
  it("registers separate synthetic users with scrypt password hashes and unique salts", () => {
    const db = getDb();
    const aliceHash = hashPassword("AliceTest#2026!");
    const bobHash = hashPassword("AliceTest#2026!"); // Same plaintext, must yield different salt/hash
    const adminHash = hashPassword("AdminTest#2026!");

    assert.ok(aliceHash.startsWith("scrypt$"));
    assert.notEqual(aliceHash, bobHash, "Identical passwords must never produce identical hashes");
    assert.equal(verifyPassword("AliceTest#2026!", aliceHash), true);
    assert.equal(verifyPassword("WrongPassword", aliceHash), false);

    aliceId = Number(
      db
        .prepare("INSERT INTO users (email, name, password_hash, role, target_exam_id) VALUES (?, ?, ?, 'student', ?)")
        .run("alice.test@example.com", "Alice Test", aliceHash, gateId).lastInsertRowid
    );
    bobId = Number(
      db
        .prepare("INSERT INTO users (email, name, password_hash, role, target_exam_id) VALUES (?, ?, ?, 'student', ?)")
        .run("bob.test@example.com", "Bob Test", bobHash, jeeId).lastInsertRowid
    );
    adminId = Number(
      db
        .prepare("INSERT INTO users (email, name, password_hash, role, target_exam_id) VALUES (?, ?, ?, 'admin', ?)")
        .run("admin.test@example.com", "Admin Test", adminHash, gateId).lastInsertRowid
    );

    assert.ok(aliceId > 0 && bobId > 0 && adminId > 0);
  });

  it("blocks duplicate emails case-insensitively at the database layer", () => {
    const db = getDb();
    assert.throws(() => {
      db.prepare("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'student')").run(
        "ALICE.TEST@EXAMPLE.COM",
        "Duplicate Alice",
        hashPassword("AnotherPass#123")
      );
    }, /UNIQUE constraint failed/i);
  });

  it("creates hashed session tokens, resolves user, and invalidates on logout", () => {
    const db = getDb();
    const { token } = createSession(aliceId, "UnitTest/1.0", "127.0.0.1");
    const rawStored = db.prepare("SELECT token_hash FROM sessions WHERE user_id = ?").get(aliceId) as { token_hash: string };
    assert.notEqual(rawStored.token_hash, token, "Session token must be hashed in DB, never stored plaintext");

    const resolved = getUserBySessionToken(token);
    assert.equal(resolved?.id, aliceId);
    assert.equal(resolved?.role, "student");

    destroySessionByToken(token);
    assert.equal(getUserBySessionToken(token), null, "Logged-out session must be invalid immediately");
  });
});

describe("2. Authentic PYQ Sources, Attribution & Multi-Facet Filtering", () => {
  it("seeds verified official portal links for GATE CSE and JEE Main over https://", () => {
    const db = getDb();
    const gateSources = db
      .prepare("SELECT official_url, verification_status FROM official_pyq_sources WHERE exam_id = ?")
      .all(gateId) as Array<{ official_url: string; verification_status: string }>;
    const jeeSources = db
      .prepare("SELECT official_url, verification_status FROM official_pyq_sources WHERE exam_id = ?")
      .all(jeeId) as Array<{ official_url: string; verification_status: string }>;

    assert.ok(gateSources.some((s) => s.official_url === "https://gate2026.iitg.ac.in/download.html"));
    assert.ok(jeeSources.some((s) => s.official_url === "https://jeemain.nta.nic.in/document-category/archive/"));
    for (const s of [...gateSources, ...jeeSources]) {
      assert.ok(s.official_url.startsWith("https://"), "Official URL must use https://");
    }
  });

  it("never labels starter sample questions as official PYQs or verified_official", () => {
    const db = getDb();
    const mislabeled = (
      db
        .prepare("SELECT COUNT(*) AS c FROM questions WHERE source_type = 'sample' AND verification_status = 'verified_official'")
        .get() as { c: number }
    ).c;
    const sampleCount = (
      db.prepare("SELECT COUNT(*) AS c FROM questions WHERE source_type = 'sample'").get() as { c: number }
    ).c;
    assert.equal(mislabeled, 0);
    assert.ok(sampleCount >= 56);
  });

  it("rejects creating a PYQ without an official https:// sourceUrl or year", () => {
    const base = {
      examId: gateId,
      subjectId: 4,
      topicId: 8,
      conceptId: 1,
      stem: "Sample validation check question stem text",
      options: ["A", "B", "C", "D"],
      correctAnswer: 0,
      explanation: "Reference explanation text",
    };

    const missingUrl = createQuestionSchema.safeParse({ ...base, sourceType: "pyq", year: 2025 });
    assert.equal(missingUrl.success, false, "PYQ without sourceUrl must be rejected");

    const httpUrl = createQuestionSchema.safeParse({ ...base, sourceType: "pyq", year: 2025, sourceUrl: "http://example.com/q.pdf" });
    assert.equal(httpUrl.success, false, "PYQ with non-https sourceUrl must be rejected");

    const missingYear = createQuestionSchema.safeParse({
      ...base,
      sourceType: "pyq",
      sourceUrl: "https://gate2026.iitg.ac.in/download.html",
    });
    assert.equal(missingYear.success, false, "PYQ without year must be rejected");

    const validPyq = createQuestionSchema.safeParse({
      ...base,
      sourceType: "pyq",
      year: 2026,
      sourceUrl: "https://gate2026.iitg.ac.in/download.html",
      sourceNote: "Verified against IIT Guwahati official master paper",
    });
    assert.equal(validPyq.success, true);
  });

  it("filters PYQs by exam, subject, topic, difficulty, sourceType, verificationStatus, and bookmarks", () => {
    const db = getDb();
    const dbms = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND name = 'DBMS'").get(gateId) as { id: number };
    const topic = db.prepare("SELECT id FROM topics WHERE subject_id = ?").get(dbms.id) as { id: number };

    const byTaxonomy = searchQuestions(db, {
      examId: gateId,
      subjectId: dbms.id,
      topicId: topic.id,
      verificationStatus: "sample_unverified",
      pageSize: 50,
    });
    assert.ok(byTaxonomy.total >= 1);
    assert.ok(byTaxonomy.questions.every((q) => q.subject_id === dbms.id && q.topic_id === topic.id));
    assert.ok(byTaxonomy.questions.every((q) => q.verification_status === "sample_unverified"));

    const onlyVerifiedPyq = searchQuestions(db, { examId: gateId, verificationStatus: "verified_official", pageSize: 50 });
    assert.ok(
      onlyVerifiedPyq.questions.every(
        (q) => q.verification_status === "verified_official" && q.source_type === "pyq" && String(q.source_url).startsWith("https://")
      ),
      "Every verified_official PYQ must carry source_type='pyq' and an https:// official source_url"
    );
    assert.equal(onlyVerifiedPyq.total, 392, "GATE CSE should currently contain the 392 imported official GATE 2021-2025 PYQs (99 in 2025 + 101 in 2024 + 43 in 2023 + 50 in 2022 + 99 in 2021)");
  });

  it("expands GATE CSE and JEE Main subjects cleanly without losing existing questions", () => {
    const db = getDb();
    const gateSubjects = (
      db.prepare("SELECT name FROM subjects WHERE exam_id = ?").all(gateId) as Array<{ name: string }>
    ).map((r) => r.name);
    for (const expected of [
      "Compiler Design",
      "Computer Organization and Architecture (COA)",
      "Theory of Computation (TOC)",
      "Discrete Mathematics",
      "Engineering Mathematics",
      "Digital Logic",
      "Programming & Data Structures",
    ]) {
      assert.ok(gateSubjects.includes(expected), `Missing GATE CS subject: ${expected}`);
    }

    const jeeSubjects = (
      db.prepare("SELECT name FROM subjects WHERE exam_id = ?").all(jeeId) as Array<{ name: string }>
    ).map((r) => r.name);
    for (const expected of ["Physics", "Organic Chemistry", "Inorganic Chemistry", "Physical Chemistry", "Coordinate Geometry"]) {
      assert.ok(jeeSubjects.includes(expected), `Missing JEE Main subject: ${expected}`);
    }

    const sampleCount = (
      db.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'sample_unverified'").get() as { c: number }
    ).c;
    const totalQuestions = (db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number }).c;
    assert.ok(sampleCount >= 56, "All 56 starter sample questions must be preserved alongside expanded sample practice");
    assert.equal(sampleCount, 189, "Expected 56 starter + 133 expanded v2 sample questions");
    assert.ok(totalQuestions >= sampleCount, "Total questions must include all preserved sample questions");
  });

  it("validates MSQ schema rules and grades mixed MCQ + MSQ + Numerical mock tests with GATE negative marking", () => {
    const base = {
      examId: gateId,
      subjectId: 4,
      topicId: 8,
      conceptId: 18,
      sourceType: "sample" as const,
      stem: "Validation check for MSQ question schema rules",
      options: ["A", "B", "C", "D"],
      explanation: "Test validation only",
    };

    assert.equal(createQuestionSchema.safeParse({ ...base, questionType: "msq", correctAnswer: [0, 2] }).success, true);
    assert.equal(createQuestionSchema.safeParse({ ...base, questionType: "msq", correctAnswer: 0 }).success, false);
    assert.equal(createQuestionSchema.safeParse({ ...base, questionType: "msq", correctAnswer: [0, 0] }).success, false);
    assert.equal(createQuestionSchema.safeParse({ ...base, questionType: "msq", correctAnswer: [0, 5] }).success, false);
    assert.equal(createQuestionSchema.safeParse({ ...base, questionType: "numerical", options: [], correctAnswer: 12.5 }).success, true);
    assert.equal(createQuestionSchema.safeParse({ ...base, questionType: "numerical", options: [], correctAnswer: [12] }).success, false);

    // Insert temporary sample MSQ + Numerical ONLY inside this isolated temp test DB
    const db = getDb();
    const msqId = Number(
      db
        .prepare(
          `INSERT INTO questions (exam_id, subject_id, topic_id, concept_id, source_type, source_note, verification_status, question_type, difficulty, marks, negative_marks, stem, options_json, correct_answer_json, explanation)
           VALUES (?, 4, 8, 18, 'sample', 'Temp test MSQ', 'sample_unverified', 'msq', 'medium', 2, 0, 'Temp test MSQ question stem', '["A","B","C","D"]', '[0,2]', 'Temp test')`
        )
        .run(gateId).lastInsertRowid
    );
    const numId = Number(
      db
        .prepare(
          `INSERT INTO questions (exam_id, subject_id, topic_id, concept_id, source_type, source_note, verification_status, question_type, difficulty, marks, negative_marks, stem, options_json, correct_answer_json, explanation)
           VALUES (?, 4, 8, 18, 'sample', 'Temp test NAT', 'sample_unverified', 'numerical', 'medium', 2, 0, 'Temp test numerical question stem', '[]', '42', 'Temp test')`
        )
        .run(gateId).lastInsertRowid
    );
    const mcq = db
      .prepare("SELECT id, correct_answer_json FROM questions WHERE exam_id = ? AND question_type = 'mcq' LIMIT 1")
      .get(gateId) as { id: number; correct_answer_json: string };

    // Use a dedicated isolated synthetic user so Bob's isolation assertions in Suite 3 stay pristine
    const mixedUserId = Number(
      db
        .prepare("INSERT INTO users (email, name, password_hash, role, target_exam_id) VALUES (?, ?, ?, 'student', ?)")
        .run("mixed.test@example.com", "Mixed Test User", hashPassword("MixedTest#2026!"), gateId).lastInsertRowid
    );

    const endsAt = new Date(Date.now() + 600_000).toISOString().replace("T", " ").slice(0, 19);
    const mixedTestId = Number(
      db
        .prepare(
          `INSERT INTO test_sessions (user_id, exam_id, title, mode, duration_seconds, positive_marks, negative_marks, ends_at, max_score, unattempted_count)
           VALUES (?, ?, 'Mixed MCQ+MSQ+NAT Test', 'custom', 600, 2, 0.67, ?, 6, 3)`
        )
        .run(mixedUserId, gateId, endsAt).lastInsertRowid
    );
    const ins = db.prepare(
      "INSERT INTO test_items (test_session_id, question_id, position, status, selected_answer_json, time_spent_seconds) VALUES (?, ?, ?, 'answered', ?, 10)"
    );
    const wrongMcq = (JSON.parse(mcq.correct_answer_json) + 1) % 4;
    ins.run(mixedTestId, mcq.id, 1, JSON.stringify(wrongMcq)); // MCQ wrong -> -0.67
    ins.run(mixedTestId, msqId, 2, JSON.stringify([0]));       // MSQ partial -> 0 (wrong, NO negative mark!)
    ins.run(mixedTestId, numId, 3, JSON.stringify("42.1"));    // Numerical within 1% -> +2

    const graded = finalizeTestSession(mixedTestId, mixedUserId, "submitted") as {
      score: number;
      correct_count: number;
      wrong_count: number;
      unattempted_count: number;
    };
    assert.equal(graded.correct_count, 1);
    assert.equal(graded.wrong_count, 2);
    assert.equal(graded.unattempted_count, 0);
    assert.equal(graded.score, 1.33, "Score should be -0.67 (MCQ) + 0 (MSQ) + 2 (NAT) = 1.33");
  });
});

describe("3. Multi-User Data Isolation, Bookmarks, Notes, Mock Tests & Analytics", () => {
  it("isolates bookmarks, notes, revision cards, and tutor threads between Alice and Bob", () => {
    const db = getDb();
    const q = db.prepare("SELECT id FROM questions WHERE exam_id = ? LIMIT 1").get(gateId) as { id: number };

    db.prepare("INSERT INTO bookmarks (user_id, question_id, note) VALUES (?, ?, 'Alice private note')").run(aliceId, q.id);
    const noteId = Number(
      db
        .prepare("INSERT INTO user_notes (user_id, title, content) VALUES (?, 'Alice Note', 'Secret study formula')")
        .run(aliceId).lastInsertRowid
    );
    const threadId = Number(
      db.prepare("INSERT INTO tutor_threads (user_id, title, exam_id) VALUES (?, 'Alice Doubt', ?)").run(aliceId, gateId)
        .lastInsertRowid
    );
    db.prepare("INSERT INTO tutor_messages (thread_id, role, content) VALUES (?, 'user', 'Alice question')").run(threadId);

    // Bob must see 0 of Alice's records
    const bobBookmarks = searchQuestions(db, { bookmarkedOnly: true, userId: bobId });
    assert.equal(bobBookmarks.total, 0);
    const aliceBookmarks = searchQuestions(db, { bookmarkedOnly: true, userId: aliceId });
    assert.equal(aliceBookmarks.total, 1);

    const bobNoteDelete = db.prepare("DELETE FROM user_notes WHERE id = ? AND user_id = ?").run(noteId, bobId);
    assert.equal(bobNoteDelete.changes, 0, "Bob must never delete Alice's note");

    const bobThreadRead = db.prepare("SELECT id FROM tutor_threads WHERE id = ? AND user_id = ?").get(threadId, bobId);
    assert.equal(bobThreadRead, undefined, "Bob must never read Alice's tutor thread");

    const bobThreadDelete = db.prepare("DELETE FROM tutor_threads WHERE id = ? AND user_id = ?").run(threadId, bobId);
    assert.equal(bobThreadDelete.changes, 0, "Bob must never delete Alice's tutor thread");
  });

  it("grades timed mock tests accurately with negative marking and blocks cross-user finalization", () => {
    const db = getDb();
    const qs = db
      .prepare("SELECT id, correct_answer_json FROM questions WHERE exam_id = ? ORDER BY id ASC LIMIT 3")
      .all(gateId) as Array<{ id: number; correct_answer_json: string }>;

    // Validate timed PYQ test config schema
    const cfg = createTestSchema.safeParse({
      examId: gateId,
      mode: "subject",
      questionCount: 3,
      durationMinutes: 10,
      sourceTypes: ["sample"],
    });
    assert.equal(cfg.success, true);

    const endsAt = new Date(Date.now() + 600_000).toISOString().replace("T", " ").slice(0, 19);
    const testId = Number(
      db
        .prepare(
          `INSERT INTO test_sessions (user_id, exam_id, title, mode, duration_seconds, positive_marks, negative_marks, ends_at, max_score, unattempted_count)
           VALUES (?, ?, 'Alice Timed Test', 'custom', 600, 4, 1, ?, 12, 3)`
        )
        .run(aliceId, gateId, endsAt).lastInsertRowid
    );

    const ins = db.prepare(
      "INSERT INTO test_items (test_session_id, question_id, position, status, selected_answer_json, time_spent_seconds) VALUES (?, ?, ?, ?, ?, 15)"
    );
    const ans0 = JSON.parse(qs[0].correct_answer_json);
    const wrongAns = typeof ans0 === "number" ? (JSON.parse(qs[1].correct_answer_json) + 1) % 4 : "wrong";

    ins.run(testId, qs[0].id, 1, "answered", JSON.stringify(ans0)); // +4
    ins.run(testId, qs[1].id, 2, "answered", JSON.stringify(wrongAns)); // -1
    ins.run(testId, qs[2].id, 3, "not_visited", null); // 0

    // Bob must NOT be able to finalize Alice's test
    assert.throws(() => finalizeTestSession(testId, bobId, "submitted"), /TEST_NOT_FOUND/);

    // Alice finalizes her own test -> 4 - 1 + 0 = 3 / 12, 1 correct, 1 wrong, 1 unattempted, accuracy = 0.5
    const result = finalizeTestSession(testId, aliceId, "submitted") as {
      score: number;
      max_score: number;
      correct_count: number;
      wrong_count: number;
      unattempted_count: number;
      accuracy: number;
    };
    assert.equal(result.score, 3);
    assert.equal(result.max_score, 12);
    assert.equal(result.correct_count, 1);
    assert.equal(result.wrong_count, 1);
    assert.equal(result.unattempted_count, 1);
    assert.equal(result.accuracy, 0.5);

    // Wrong answer automatically queued Alice's revision card ONLY
    const aliceRev = (db.prepare("SELECT COUNT(*) AS c FROM revision_cards WHERE user_id = ?").get(aliceId) as { c: number }).c;
    const bobRev = (db.prepare("SELECT COUNT(*) AS c FROM revision_cards WHERE user_id = ?").get(bobId) as { c: number }).c;
    assert.ok(aliceRev >= 1);
    assert.equal(bobRev, 0);
  });

  it("records practice attempts, computes isolated analytics, and enforces role permissions", () => {
    const db = getDb();
    const q = db
      .prepare("SELECT id, correct_answer_json FROM questions WHERE exam_id = ? LIMIT 1")
      .get(jeeId) as { id: number; correct_answer_json: string };

    const res = recordQuestionAttempt({
      userId: bobId,
      questionId: q.id,
      mode: "pyq",
      selectedAnswer: JSON.parse(q.correct_answer_json),
      timeSpentSeconds: 42,
      confidence: 3,
    });
    assert.equal(res.isCorrect, true);

    const aliceAttempts = (db.prepare("SELECT COUNT(*) AS c FROM question_attempts WHERE user_id = ?").get(aliceId) as { c: number }).c;
    const bobAttempts = (db.prepare("SELECT COUNT(*) AS c FROM question_attempts WHERE user_id = ?").get(bobId) as { c: number }).c;
    assert.equal(aliceAttempts, 2, "Alice has exactly her 2 mock-test attempts");
    assert.equal(bobAttempts, 1, "Bob has exactly his 1 practice attempt");

    // Role isolation check
    const aliceRole = (db.prepare("SELECT role FROM users WHERE id = ?").get(aliceId) as { role: string }).role;
    const adminRole = (db.prepare("SELECT role FROM users WHERE id = ?").get(adminId) as { role: string }).role;
    assert.equal(aliceRole, "student");
    assert.equal(adminRole, "admin");
  });

  it("persists all user records across DB close and reopen", () => {
    resetDbForTests();
    const reopened = getDb();
    const users = (reopened.prepare("SELECT COUNT(*) AS c FROM users WHERE id IN (?, ?, ?)").get(aliceId, bobId, adminId) as { c: number }).c;
    const notes = (reopened.prepare("SELECT COUNT(*) AS c FROM user_notes WHERE user_id = ?").get(aliceId) as { c: number }).c;
    assert.equal(users, 3);
    assert.equal(notes, 1);
  });

  it("throws AiNotConfiguredError instead of returning fake AI responses when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    await assert.rejects(
      () =>
        generateTutorReply({
          systemInstruction: "Test mentor",
          history: [{ role: "user", content: "Explain Normalization" }],
        }),
      AiNotConfiguredError
    );
  });
});
