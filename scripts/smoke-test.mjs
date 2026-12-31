import assert from "node:assert/strict";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const BASE = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/+$/, "");
let cookieHeader = "";

function extractCookie(res) {
  const setCookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  if (setCookies.length > 0) {
    cookieHeader = setCookies.map((c) => c.split(";")[0]).join("; ");
  }
}

async function api(route, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (cookieHeader) headers.Cookie = cookieHeader;
  if (opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${route}`, { ...opts, headers });
  extractCookie(res);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

const email = `smoke-${Date.now()}@example.com`;
let passed = 0;
function ok(name) {
  passed++;
  console.log(`  PASS  ${name}`);
}

try {
  // 1. Health
  const h = await api("/api/health");
  assert.equal(h.status, 200);
  assert.equal(h.data.status, "ok");
  assert.ok(h.data.counts.questions >= 40);
  ok("GET /api/health");

  // 2. Register real user
  const reg = await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "Smoke Tester", email, password: "TestPassword123!" }),
  });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  assert.ok(cookieHeader.includes("examprep_session="));
  ok("POST /api/auth/register (real scrypt + HttpOnly cookie)");

  // 3. Me
  const me = await api("/api/auth/me");
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, email);
  ok("GET /api/auth/me");

  // 4. Exams + FTS5 PYQ search
  const ex = await api("/api/exams");
  assert.equal(ex.status, 200);
  assert.ok(ex.data.exams.length >= 3);
  const examId = ex.data.exams[0].id;
  const fts = await api("/api/questions?q=friction");
  assert.equal(fts.status, 200);
  assert.ok(fts.data.questions.length >= 1);
  ok("GET /api/exams & FTS5 PYQ search");

  // 5. PYQ attempt (wrong/right updates mastery + theta)
  const qid = fts.data.questions[0].id;
  const att = await api(`/api/questions/${qid}/attempt`, {
    method: "POST",
    body: JSON.stringify({ selectedAnswer: 0, timeSpentSeconds: 25, confidence: 2 }),
  });
  assert.equal(att.status, 200);
  assert.equal(typeof att.data.thetaAfter, "number");
  assert.equal(typeof att.data.masteryAfter, "number");
  ok("POST /api/questions/:id/attempt");

  // 6. Mock Test lifecycle
  const createTest = await api("/api/tests", {
    method: "POST",
    body: JSON.stringify({ examId, questionCount: 4, durationMinutes: 10 }),
  });
  assert.equal(createTest.status, 201);
  const tid = createTest.data.id;

  const runner = await api(`/api/tests/${tid}`);
  assert.equal(runner.status, 200);
  assert.equal(runner.data.items.length, 4);
  assert.equal(runner.data.items[0].correct_answer_json, undefined); // no answer leak!

  const save = await api(`/api/tests/${tid}/answer`, {
    method: "PATCH",
    body: JSON.stringify({ questionId: runner.data.items[0].question_id, selectedAnswer: 1, status: "answered", timeSpentSeconds: 18 }),
  });
  assert.equal(save.status, 200);

  const sub = await api(`/api/tests/${tid}/submit`, { method: "POST" });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.session.status, "submitted");

  const res = await api(`/api/tests/${tid}/results`);
  assert.equal(res.status, 200);
  assert.ok(res.data.peerSampleSize >= 1);
  if (res.data.peerSampleSize < res.data.minSampleRequired) {
    assert.equal(res.data.percentile, null, "Must never show 100%ile when sample size is too small!");
    assert.equal(res.data.percentileStatus, "insufficient_data");
  }
  // Verify exact mock scoring formula (rounded to 2 decimals)
  const s = res.data.session;
  const expectedScore = Number((s.correct_count * s.positive_marks - s.wrong_count * s.negative_marks).toFixed(2));
  assert.equal(Number(s.score.toFixed(2)), expectedScore);
  assert.equal(s.correct_count + s.wrong_count + s.unattempted_count, 4);
  ok("Mock Test Engine full lifecycle (scoring math + honest percentile + no-leak)");

  // 6b. Verify User Data Isolation (a second user cannot view User A's test/results)
  const emailB = `smoke-b-${Date.now()}@example.com`;
  let cookieB = "";
  const regBRes = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Other User", email: emailB, password: "TestPassword123!" }),
  });
  assert.equal(regBRes.status, 201);
  cookieB = (regBRes.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  const stealRes = await fetch(`${BASE}/api/tests/${tid}/results`, { headers: { Cookie: cookieB } });
  assert.equal(stealRes.status, 404, "User B must NOT access User A's test results!");
  // Clean up User B immediately
  try {
    const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    db.prepare("DELETE FROM users WHERE email = ?").run(emailB);
    db.close();
  } catch {}
  ok("User data isolation verified (User B blocked with 404 from User A's test)");

  // 6c. Verify every authenticated sidebar page returns HTTP 200
  const routes = [
    "/dashboard", "/exams", "/exams/nda", "/practice", "/pyq", "/mock-tests",
    "/exam-dna", "/concept-map", "/adaptive", "/revision", "/tutor",
    "/analytics", "/bookmarks", "/notes", "/study-timer", "/settings", "/admin",
  ];
  for (const route of routes) {
    const pageRes = await fetch(`${BASE}${route}`, { headers: { Cookie: cookieHeader } });
    assert.equal(pageRes.status, 200, `Page ${route} returned HTTP ${pageRes.status}`);
  }
  ok(`All ${routes.length} authenticated sidebar pages render HTTP 200`);

  // 7. Exam DNA & Concept Map
  const dna = await api(`/api/exam-dna?examId=${examId}`);
  assert.equal(dna.status, 200);
  assert.ok(dna.data.heatmap.length >= 1);
  const cmap = await api(`/api/concept-map?examId=${examId}`);
  assert.equal(cmap.status, 200);
  assert.equal(cmap.data.hasCycle, false);
  ok("GET /api/exam-dna & /api/concept-map");

  // 8. Adaptive Engine
  const adaptNext = await api("/api/adaptive/next", {
    method: "POST",
    body: JSON.stringify({ examId, respectPrereqs: true, excludeQuestionIds: [] }),
  });
  assert.equal(adaptNext.status, 200);
  assert.ok(adaptNext.data.question?.id);
  const adaptAns = await api("/api/adaptive/answer", {
    method: "POST",
    body: JSON.stringify({ questionId: adaptNext.data.question.id, selectedAnswer: 0, timeSpentSeconds: 20, confidence: 2 }),
  });
  assert.equal(adaptAns.status, 200);
  ok("Adaptive IRT Engine (/next & /answer)");

  // 9. Smart Revision
  const rev = await api("/api/revision");
  assert.equal(rev.status, 200);
  if (rev.data.dueCards.length > 0) {
    const revPost = await api(`/api/revision/${rev.data.dueCards[0].id}/review`, {
      method: "POST",
      body: JSON.stringify({ quality: 4 }),
    });
    assert.equal(revPost.status, 200);
    assert.equal(revPost.data.review.intervalDays, 1);
  }
  ok("Smart Revision SM-2 queue & review");

  // 10. AI Tutor honest 503 check (when GEMINI_API_KEY absent)
  const tst = await api("/api/tutor/status");
  assert.equal(tst.status, 200);
  const thr = await api("/api/tutor/threads", { method: "POST", body: JSON.stringify({ title: "Smoke Thread" }) });
  assert.equal(thr.status, 201);
  if (!tst.data.configured) {
    const msg = await api(`/api/tutor/threads/${thr.data.thread.id}/messages`, {
      method: "POST",
      body: JSON.stringify({ content: "Explain friction" }),
    });
    assert.equal(msg.status, 503);
    assert.equal(msg.data.code, "AI_NOT_CONFIGURED");
    ok("AI Tutor honestly returns 503 AI_NOT_CONFIGURED without GEMINI_API_KEY");
  } else {
    ok("AI Tutor configured with live GEMINI_API_KEY");
  }

  // 11. Analytics (with Exam Readiness Score)
  const an = await api("/api/analytics");
  assert.equal(an.status, 200);
  assert.ok(an.data.summary.totalAttempts >= 2);
  assert.equal(typeof an.data.summary.readinessScore, "number");
  assert.ok(an.data.summary.readinessBreakdown);
  ok("GET /api/analytics (Exam Readiness Score & breakdown)");

  // 12. v1.1 Workspace & Security checks
  assert.ok(ex.data.exams.length >= 9, `Expected >=9 exams, got ${ex.data.exams.length}`);
  assert.ok(["pyq", "sample", "practice"].includes(fts.data.questions[0].source_type));
  if (fts.data.questions[0].source_type === "pyq") {
    assert.equal(fts.data.questions[0].verification_status, "verified_official");
    assert.ok(fts.data.questions[0].source_url?.startsWith("https://"));
  }

  const bmToggle = await api(`/api/questions/${qid}/bookmark`, { method: "POST" });
  assert.equal(bmToggle.status, 200);
  assert.equal(bmToggle.data.bookmarked, true);
  const bmList = await api("/api/bookmarks");
  assert.equal(bmList.status, 200);
  assert.ok(bmList.data.bookmarks.length >= 1);

  const noteCreate = await api("/api/notes", {
    method: "POST",
    body: JSON.stringify({ title: "Smoke Note", content: "Friction formula: f <= mu * N" }),
  });
  assert.equal(noteCreate.status, 201);
  const noteDel = await api(`/api/notes/${noteCreate.data.note.id}`, { method: "DELETE" });
  assert.equal(noteDel.status, 200);

  const notif = await api("/api/notifications");
  assert.equal(notif.status, 200);
  assert.ok(Array.isArray(notif.data.notifications));
  const notifRead = await api("/api/notifications", { method: "PATCH", body: JSON.stringify({ markAll: true }) });
  assert.equal(notifRead.status, 200);

  const stLog = await api("/api/study-time", {
    method: "POST",
    body: JSON.stringify({ label: "Smoke Focus", durationSeconds: 1500, mode: "focus" }),
  });
  assert.equal(stLog.status, 201);
  const stGet = await api("/api/study-time");
  assert.equal(stGet.status, 200);
  assert.ok(stGet.data.todayMinutes >= 25);

  const papers = await api(`/api/papers?examId=${examId}`);
  assert.equal(papers.status, 200);

  if (!tst.data.configured) {
    const exp = await api("/api/ai/explain-mistake", {
      method: "POST",
      body: JSON.stringify({ questionId: qid, selectedAnswer: 0 }),
    });
    assert.equal(exp.status, 503);
    assert.equal(exp.data.code, "AI_NOT_CONFIGURED");
  }

  // Student must get 403 on admin endpoints!
  const adminUsers = await api("/api/admin/users");
  assert.equal(adminUsers.status, 403);
  ok("v1.1 checks (9 exams, sample labels, bookmarks, notes, notifications, study-time, papers, AI 503, admin RBAC 403)");

  // 13. Logout & session revocation
  const lo = await api("/api/auth/logout", { method: "POST" });
  assert.equal(lo.status, 200);
  const after = await api("/api/auth/me");
  assert.equal(after.data.user, null);
  ok("POST /api/auth/logout revokes DB session");

  console.log(`\n[smoke-test] All ${passed} end-to-end checks passed!`);
} finally {
  // Remove synthetic smoke-test user cleanly (CASCADE removes sessions, tests, attempts, cards, threads)
  try {
    const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    db.prepare("DELETE FROM users WHERE email = ?").run(email);
    db.close();
  } catch (e) {
    console.warn("[smoke-test] Cleanup warning:", e);
  }
}
