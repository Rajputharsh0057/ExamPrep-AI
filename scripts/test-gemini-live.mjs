import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const BASE = (process.argv[2] || "http://127.0.0.1:3096").replace(/\/+$/, "");
const email = `gemini-test-${Date.now()}@example.com`;
let cookie = "";

async function req(route, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (cookie) headers.Cookie = cookie;
  if (opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${route}`, { ...opts, headers });
  const sc = res.headers.getSetCookie?.() ?? [];
  if (sc.length > 0) cookie = sc.map((c) => c.split(";")[0]).join("; ");
  const data = await res.json();
  return { status: res.status, data };
}

try {
  // 1. Check status
  const st = await req("/api/tutor/status");
  console.log("[gemini-test] status:", st.status, st.data.configured, st.data.model);
  assert.equal(st.status, 200);
  assert.equal(st.data.configured, true, "Expected GEMINI_API_KEY to be configured in .env.local");

  // 2. Register test user
  const reg = await req("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "AI Test Student", email, password: "TestPassword123!" }),
  });
  assert.equal(reg.status, 201);

  // 3. Pick a real question & create a wrong attempt
  const qs = await req("/api/questions?q=friction");
  const q = qs.data.questions[0];
  await req(`/api/questions/${q.id}/attempt`, {
    method: "POST",
    body: JSON.stringify({ selectedAnswer: 0, timeSpentSeconds: 20, confidence: 2 }),
  });

  // 4. Create thread linked to question & send first message
  const thr = await req("/api/tutor/threads", {
    method: "POST",
    body: JSON.stringify({ questionId: q.id }),
  });
  assert.equal(thr.status, 201);
  const tid = thr.data.thread.id;

  const m1 = await req(`/api/tutor/threads/${tid}/messages`, {
    method: "POST",
    body: JSON.stringify({ content: "Explain this friction question step by step in 4 short lines." }),
  });
  console.log("[gemini-test] turn 1 status:", m1.status, m1.data.assistantMessage ? `model=${m1.data.assistantMessage.model}, chars=${m1.data.assistantMessage.content.length}, tokens=${m1.data.assistantMessage.completion_tokens}` : m1.data);
  if (m1.status !== 200) {
    process.exitCode = 2;
  } else {
    // 5. Follow-up question in same thread
    const m2 = await req(`/api/tutor/threads/${tid}/messages`, {
      method: "POST",
      body: JSON.stringify({ content: "What if the applied force was 25 N instead of 15 N?" }),
    });
    console.log("[gemini-test] turn 2 status:", m2.status, m2.data.assistantMessage ? `chars=${m2.data.assistantMessage.content.length}` : m2.data);

    // 6. Test AI Mistake Explainer endpoint
    const exp = await req("/api/ai/explain-mistake", {
      method: "POST",
      body: JSON.stringify({ questionId: q.id, selectedAnswer: 0 }),
    });
    console.log("[gemini-test] explain-mistake status:", exp.status, exp.data.explanation ? `model=${exp.data.model}, chars=${exp.data.explanation.length}` : exp.data);
  }
} finally {
  // Always clean up synthetic user from test DB
  const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
  if (fs.existsSync(dbPath)) {
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    db.prepare("DELETE FROM users WHERE email = ?").run(email);
    db.close();
  }
}
