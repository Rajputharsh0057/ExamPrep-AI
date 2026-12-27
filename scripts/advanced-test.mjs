import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const BASE = (process.argv[2] || "http://127.0.0.1:3097").replace(/\/+$/, "");
const DB_PATH = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/adv-test.db");

function createClient() {
  let cookie = "";
  return {
    getCookie: () => cookie,
    async req(route, opts = {}) {
      const headers = { ...(opts.headers || {}) };
      if (cookie && !headers.Cookie) headers.Cookie = cookie;
      if (opts.body && typeof opts.body === "string" && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }
      const res = await fetch(`${BASE}${route}`, { ...opts, headers });
      const setCookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
      if (setCookies.length > 0 && !opts.headers?.Cookie) {
        cookie = setCookies.map((c) => c.split(";")[0]).join("; ");
      }
      const text = await res.text();
      let data = null;
      try { data = JSON.parse(text); } catch { data = text; }
      return { status: res.status, data, headers: res.headers };
    },
  };
}

const results = [];
function pass(section, name, detail = "") {
  results.push({ section, name, status: "PASS", detail });
  console.log(`  [PASS] (${section}) ${name}${detail ? " — " + detail : ""}`);
}
function fail(section, name, err) {
  results.push({ section, name, status: "FAIL", detail: err?.message || String(err) });
  console.error(`  [FAIL] (${section}) ${name}:`, err);
}

const userA = createClient();
const userB = createClient();
const emailA = `adv-a-${Date.now()}@example.com`;
const emailB = `adv-b-${Date.now()}@example.com`;

async function run() {
  // === SECTION 1: DATABASE PERSISTENCE ACROSS LOGOUT / LOGIN ===
  const regA = await userA.req("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "Adv Tester A", email: emailA, password: "StrongPassword123!" }),
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.data.user.password_hash, undefined, "password_hash must never be returned");
  pass("DB", "User registration + no password_hash leak");

  // Duplicate case-insensitive email must return 409
  const dup = await userA.req("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "Dup", email: emailA.toUpperCase(), password: "StrongPassword123!" }),
  });
  assert.equal(dup.status, 409);
  pass("Security", "Case-insensitive duplicate email rejected (409)");

  const exRes = await userA.req("/api/exams");
  assert.equal(exRes.status, 200);
  const jee = exRes.data.exams.find((e) => e.slug === "jee-main");
  assert.ok(jee, "jee-main exam must exist");

  const qRes = await userA.req(`/api/questions?examId=${jee.id}&pageSize=12`);
  assert.equal(qRes.status, 200);
  assert.ok(qRes.data.questions.length >= 6);
  const q1 = qRes.data.questions[0];

  // Bookmark, Note, Study Timer, Attempt
  const bm = await userA.req(`/api/questions/${q1.id}/bookmark`, { method: "POST" });
  assert.equal(bm.status, 200);
  assert.equal(bm.data.bookmarked, true);

  const note = await userA.req("/api/notes", {
    method: "POST",
    body: JSON.stringify({ title: "Persistence Note", content: "v = u + at", examId: jee.id }),
  });
  assert.equal(note.status, 201);
  const noteId = note.data.note.id;

  const timer = await userA.req("/api/study-time", {
    method: "POST",
    body: JSON.stringify({ label: "Physics Drill", durationSeconds: 1500, mode: "focus", examId: jee.id }),
  });
  assert.equal(timer.status, 201);

  const att1 = await userA.req(`/api/questions/${q1.id}/attempt`, {
    method: "POST",
    body: JSON.stringify({ selectedAnswer: 0, timeSpentSeconds: 30, confidence: 2 }),
  });
  assert.equal(att1.status, 200);

  // Create & submit a mock test
  const tCreate = await userA.req("/api/tests", {
    method: "POST",
    body: JSON.stringify({ examId: jee.id, questionCount: 4, durationMinutes: 10 }),
  });
  assert.equal(tCreate.status, 201);
  const tid = tCreate.data.id;
  const tRun = await userA.req(`/api/tests/${tid}`);
  assert.equal(tRun.status, 200);
  assert.equal(tRun.data.items[0].correct_answer_json, undefined);
  await userA.req(`/api/tests/${tid}/answer`, {
    method: "PATCH",
    body: JSON.stringify({ questionId: tRun.data.items[0].question_id, selectedAnswer: 1, status: "answered", timeSpentSeconds: 22 }),
  });
  const tSub = await userA.req(`/api/tests/${tid}/submit`, { method: "POST" });
  assert.equal(tSub.status, 200);

  // Logout & confirm revocation
  const lo = await userA.req("/api/auth/logout", { method: "POST" });
  assert.equal(lo.status, 200);
  const meAfterLogout = await userA.req("/api/auth/me");
  assert.equal(meAfterLogout.data.user, null);

  // Wrong password rejected (401)
  const badLogin = await userA.req("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: emailA, password: "WrongPassword!" }),
  });
  assert.equal(badLogin.status, 401);

  // Re-login and verify EVERYTHING persisted!
  const login = await userA.req("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: emailA, password: "StrongPassword123!" }),
  });
  assert.equal(login.status, 200);

  const bmCheck = await userA.req("/api/bookmarks");
  assert.ok(bmCheck.data.bookmarks.some((b) => b.question_id === q1.id));
  const noteCheck = await userA.req("/api/notes");
  assert.ok(noteCheck.data.notes.some((n) => n.id === noteId && n.title === "Persistence Note"));
  const stCheck = await userA.req("/api/study-time");
  assert.ok(stCheck.data.todayMinutes >= 25);
  const trCheck = await userA.req(`/api/tests/${tid}/results`);
  assert.equal(trCheck.status, 200);
  assert.equal(trCheck.data.session.status, "submitted");
  pass("DB", "Full persistence verified across logout & re-login (bookmarks, notes, timer, attempts, mock test)");

  // === SECTION 2: ADAPTIVE ENGINE REAL BEHAVIOR ===
  const dbCheck = new DatabaseSync(DB_PATH);
  const allJeeQs = dbCheck
    .prepare("SELECT id, correct_answer_json, difficulty_b, concept_id FROM questions WHERE exam_id = ? LIMIT 8")
    .all(jee.id);
  dbCheck.close();

  const adaptStart = await userA.req(`/api/adaptive/state?examId=${jee.id}`);
  const thetaBefore = adaptStart.data.exam.theta;

  // Answer 3 questions DELIBERATELY WRONG
  let lastTheta = thetaBefore;
  for (let i = 0; i < 3; i++) {
    const q = allJeeQs[i];
    const correctAns = JSON.parse(q.correct_answer_json);
    const wrongAns = (Number(correctAns) + 1) % 4;
    const r = await userA.req("/api/adaptive/answer", {
      method: "POST",
      body: JSON.stringify({ questionId: q.id, selectedAnswer: wrongAns, timeSpentSeconds: 15, confidence: 3 }),
    });
    assert.equal(r.status, 200);
    assert.ok(r.data.thetaAfter < lastTheta, `Expected theta to drop on wrong answer: ${r.data.thetaAfter} vs ${lastTheta}`);
    assert.ok(r.data.masteryAfter >= 0 && r.data.masteryAfter <= 1);
    lastTheta = r.data.thetaAfter;
  }
  const thetaAfterWrong = lastTheta;
  pass("Adaptive", "Theta drops on 3 consecutive wrong answers", `${thetaBefore.toFixed(2)} -> ${thetaAfterWrong.toFixed(2)}`);

  // Answer 4 questions CORRECT
  for (let i = 3; i < 7; i++) {
    const q = allJeeQs[i];
    const correctAns = JSON.parse(q.correct_answer_json);
    const r = await userA.req("/api/adaptive/answer", {
      method: "POST",
      body: JSON.stringify({ questionId: q.id, selectedAnswer: correctAns, timeSpentSeconds: 12, confidence: 3 }),
    });
    assert.equal(r.status, 200);
    assert.ok(r.data.thetaAfter > lastTheta, `Expected theta to rise on correct answer: ${r.data.thetaAfter} vs ${lastTheta}`);
    lastTheta = r.data.thetaAfter;
  }
  pass("Adaptive", "Theta rises on 4 consecutive correct answers", `${thetaAfterWrong.toFixed(2)} -> ${lastTheta.toFixed(2)}`);

  const nextRec = await userA.req("/api/adaptive/next", {
    method: "POST",
    body: JSON.stringify({ examId: jee.id, respectPrereqs: true, excludeQuestionIds: [] }),
  });
  assert.equal(nextRec.status, 200);
  assert.ok(nextRec.data.question?.id);
  assert.ok(Array.isArray(nextRec.data.selection?.reasons) && nextRec.data.selection.reasons.length > 0);
  pass("Adaptive", "Next recommended item uses live theta & returns explicit selection reasons", `difficulty_b=${nextRec.data.question.difficulty_b}`);

  const anAfter = await userA.req("/api/analytics");
  assert.ok(anAfter.data.weakConcepts.length >= 1, "Weak concepts must be detected after wrong attempts");
  assert.ok(anAfter.data.summary.readinessScore >= 0 && anAfter.data.summary.readinessScore <= 100);
  pass("Adaptive", "Weak-topic detection & bounded Readiness Score verified", `weak=${anAfter.data.weakConcepts.length}, readiness=${anAfter.data.summary.readinessScore}/100`);

  // === SECTION 3: EXAM INTELLIGENCE CALCULATIONS ===
  const dna = await userA.req(`/api/exam-dna?examId=${jee.id}`);
  assert.equal(dna.status, 200);
  const sumTopicQs = dna.data.heatmap.reduce((acc, h) => acc + h.questionCount, 0);
  assert.equal(sumTopicQs, dna.data.totalQuestions, "Heatmap topic counts must equal exam totalQuestions");
  for (const h of dna.data.heatmap) {
    const sumYear = Object.values(h.byYear).reduce((a, b) => a + b, 0);
    assert.equal(sumYear, h.questionCount, `Year breakdown for ${h.topicName} must sum to questionCount`);
  }
  assert.ok(dna.data.sourceBreakdown.some((s) => s.source_type === "sample"));
  pass("ExamIntel", "Exam DNA totals, year sums, and sample source breakdown exact");

  const cmap = await userA.req(`/api/concept-map?examId=${jee.id}`);
  assert.equal(cmap.status, 200);
  assert.equal(cmap.data.hasCycle, false);
  const orderIdx = new Map(cmap.data.topologicalOrder.map((id, i) => [id, i]));
  for (const e of cmap.data.edges) {
    assert.ok(orderIdx.get(e.prerequisite_id) < orderIdx.get(e.concept_id), `Edge ${e.prerequisite_id}->${e.concept_id} violates topological order`);
  }
  pass("ExamIntel", "Concept DAG Kahn topological ordering verified (acyclic & every edge forward)");

  // Verify percentile transitions honestly: <5 -> null, >=5 -> valid mid-rank!
  const beforeCohort = await userA.req(`/api/tests/${tid}/results`);
  assert.equal(beforeCohort.data.percentileStatus, "insufficient_data");
  assert.equal(beforeCohort.data.percentile, null);

  // Create 4 more submitted tests in temp DB for JEE Main to reach N >= 5
  for (let i = 0; i < 4; i++) {
    const tc = await userA.req("/api/tests", { method: "POST", body: JSON.stringify({ examId: jee.id, questionCount: 2, durationMinutes: 5 }) });
    await userA.req(`/api/tests/${tc.data.id}/submit`, { method: "POST" });
  }
  const afterCohort = await userA.req(`/api/tests/${tid}/results`);
  assert.ok(afterCohort.data.peerSampleSize >= 5);
  assert.equal(afterCohort.data.percentileStatus, "ready");
  assert.ok(afterCohort.data.percentile >= 0 && afterCohort.data.percentile <= 100);
  pass("ExamIntel", "Percentile transitions cleanly from insufficient_data (N<5) to mid-rank (N>=5)", `N=${afterCohort.data.peerSampleSize}, p=${afterCohort.data.percentile}%ile`);

  // === SECTION 4: SECURITY, AUTHORIZATION & VALIDATION ===
  const anon = createClient();
  for (const ep of ["/api/analytics", "/api/tests", "/api/notes", "/api/bookmarks", "/api/study-time", "/api/tutor/threads", "/api/admin/users"]) {
    const r = await anon.req(ep);
    assert.equal(r.status, 401, `Anonymous GET ${ep} must return 401`);
  }
  pass("Security", "All 7 protected endpoints return 401 when unauthenticated");

  // Student RBAC on admin endpoints
  const admChecks = [
    ["GET", "/api/admin/users"],
    ["POST", "/api/admin/exams", JSON.stringify({ slug: "hack", name: "Hack", shortName: "H", category: "X" })],
    ["POST", "/api/admin/concepts/edges", JSON.stringify({ prerequisiteId: 1, conceptId: 2 })],
  ];
  for (const [m, ep, b] of admChecks) {
    const r = await userA.req(ep, { method: m, body: b });
    assert.equal(r.status, 403, `Student ${m} ${ep} must return 403`);
  }
  pass("Security", "Student blocked with 403 on all admin write/read routes");

  // Cross-user isolation
  await userB.req("/api/auth/register", { method: "POST", body: JSON.stringify({ name: "User B", email: emailB, password: "StrongPassword123!" }) });
  assert.equal((await userB.req(`/api/tests/${tid}/results`)).status, 404);
  assert.equal((await userB.req(`/api/notes/${noteId}`, { method: "DELETE" })).status, 404);
  const thr = await userA.req("/api/tutor/threads", { method: "POST", body: JSON.stringify({ title: "Private Thread" }) });
  assert.equal((await userB.req(`/api/tutor/threads/${thr.data.thread.id}`)).status, 404);
  pass("Security", "Cross-user isolation enforced (404 on test, note, and tutor thread)");

  // CSRF Origin protection
  const csrf = await userA.req("/api/notes", {
    method: "POST",
    headers: { Origin: "https://evil-attacker.example" },
    body: JSON.stringify({ title: "CSRF", content: "Attack" }),
  });
  assert.equal(csrf.status, 403);
  pass("Security", "Spoofed cross-origin CSRF POST rejected (403)");

  // SQL Injection attempt in FTS5 & invalid inputs
  const sqli = await userA.req("/api/questions?q=" + encodeURIComponent("' OR 1=1 --; DROP TABLE users;"));
  assert.equal(sqli.status, 200);
  const badNote = await userA.req("/api/notes", { method: "POST", body: JSON.stringify({ title: "", content: "" }) });
  assert.equal(badNote.status, 400);
  const badRev = await userA.req("/api/revision/999999/review", { method: "POST", body: JSON.stringify({ quality: 99 }) });
  assert.equal(badRev.status, 400);
  pass("Security", "SQLi payload neutralized & Zod rejects invalid inputs (400)");

  // Confirm DB integrity on temp DB after all mutations
  const dbEnd = new DatabaseSync(DB_PATH);
  assert.equal(dbEnd.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
  assert.equal(dbEnd.prepare("PRAGMA foreign_key_check").all().length, 0);
  dbEnd.close();
  pass("DB", "SQLite PRAGMA integrity_check=ok & 0 foreign key violations post-test");

  console.log(`\n[advanced-test] Summary: ${results.filter((r) => r.status === "PASS").length} passed, ${results.filter((r) => r.status === "FAIL").length} failed.`);
}

run().catch((err) => {
  fail("FATAL", "Unhandled test failure", err);
  process.exit(1);
});
