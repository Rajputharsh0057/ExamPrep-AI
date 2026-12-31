import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SAMPLE_NOTE = "ExamPrep AI starter sample question — NOT an official past exam paper.";
const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const papersDir = path.join(path.dirname(dbPath), "papers");

function runNodeScript(relScript) {
  console.log(`[start] Running ${relScript}...`);
  const res = spawnSync(process.execPath, [path.resolve(process.cwd(), relScript)], {
    stdio: "inherit",
    env: process.env,
  });
  if (res.status !== 0) {
    console.error(`[start] Failed running ${relScript} (exit ${res.status})`);
    process.exit(res.status ?? 1);
  }
}

// 1. Ensure persistent disk directories exist and are writable
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
fs.mkdirSync(papersDir, { recursive: true });

// 2. Safe idempotent schema init + additive migrations (never drops existing user data)
runNodeScript("scripts/init-db.mjs");

// 3. Idempotent starter seeding (only inserts missing exams/concepts/sample questions)
runNodeScript("scripts/seed.mjs");
runNodeScript("scripts/seed-extra-exams.mjs");

// 3b. Idempotent verified official PYQ batches (only imported:true files, ON CONFLICT DO NOTHING)
runNodeScript("scripts/seed-pyq-batches.mjs");

// 3c. Idempotent expanded sample practice bank across all 9 exams (strictly sample_unverified)
runNodeScript("scripts/seed-sample-expansion.mjs");

// 3d. Idempotent verified official non-GATE PYQ batches (never touches GATE CSE)
runNodeScript("scripts/seed-non-gate-batches.mjs");

// 4. Ensure all 56 starter sample questions retain honest Sample Question source_note
//    and rebuild FTS5 metadata index only if outdated or out of sync.
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");
const updatedNotes = db
  .prepare("UPDATE questions SET source_note = ? WHERE source_type = 'sample' AND source_note = ''")
  .run(SAMPLE_NOTE).changes;
if (updatedNotes > 0) {
  console.log(`[start] Populated sample source_note on ${updatedNotes} question(s).`);
}

const ftsCols = db.prepare("PRAGMA table_info(questions_fts)").all().map((c) => c.name);
const qCount = db.prepare("SELECT COUNT(*) AS c FROM questions").get().c;
const ftsCount = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get().c;
const needsFtsRebuild = !ftsCols.includes("concept_name") || !ftsCols.includes("topic_name") || qCount !== ftsCount;
db.close();

if (needsFtsRebuild) {
  runNodeScript("scripts/rebuild-fts.mjs");
} else {
  console.log(`[start] FTS5 metadata index healthy (${ftsCount}/${qCount}).`);
}

// 5. Log safe non-secret runtime readiness summary
console.log("[start] Launching ExamPrep AI standalone server:", {
  nodeEnv: process.env.NODE_ENV || "production",
  port: process.env.PORT || "3000",
  databasePath: dbPath,
  cookieSecure: process.env.COOKIE_SECURE || "(auto)",
  appOriginConfigured: Boolean(process.env.APP_ORIGIN?.trim()),
  geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
});

// 6. Launch Next.js standalone server and forward shutdown signals cleanly
const server = spawn(process.execPath, [path.resolve(process.cwd(), "server.js")], {
  stdio: "inherit",
  env: process.env,
});

for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => server.kill(sig));
}
server.on("exit", (code) => process.exit(code ?? 0));
