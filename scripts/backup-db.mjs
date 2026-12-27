import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const args = process.argv.slice(2);
const outArg = args.find((a) => !a.startsWith("--"));
const verifyRestore = args.includes("--verify-restore");

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
if (!fs.existsSync(dbPath)) {
  console.error(`[backup-db] Source database not found: ${dbPath}`);
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const defaultOut = path.join(path.dirname(dbPath), `backup-${stamp}.db`);
const backupPath = path.resolve(process.cwd(), outArg || defaultOut);

if (backupPath === dbPath) {
  console.error("[backup-db] Refusing to overwrite the live database path.");
  process.exit(1);
}

fs.mkdirSync(path.dirname(backupPath), { recursive: true });
if (fs.existsSync(backupPath)) {
  fs.unlinkSync(backupPath);
}

// Create consistent single-file snapshot (safe even in WAL mode)
const src = new DatabaseSync(dbPath);
src.exec(`VACUUM INTO '${backupPath.replace(/'/g, "''")}'`);
src.close();

function inspectDb(filePath) {
  const d = new DatabaseSync(filePath, { readOnly: true });
  const integrity = d.prepare("PRAGMA integrity_check").get()?.integrity_check;
  const fkErrors = d.prepare("PRAGMA foreign_key_check").all().length;
  const counts = {
    questions: d.prepare("SELECT COUNT(*) AS c FROM questions").get().c,
    verified_official: d.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'verified_official'").get().c,
    sample_unverified: d.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'sample_unverified'").get().c,
    questions_fts: d.prepare("SELECT COUNT(*) AS c FROM questions_fts").get().c,
    users: d.prepare("SELECT COUNT(*) AS c FROM users").get().c,
    bookmarks: d.prepare("SELECT COUNT(*) AS c FROM bookmarks").get().c,
    user_notes: d.prepare("SELECT COUNT(*) AS c FROM user_notes").get().c,
    question_attempts: d.prepare("SELECT COUNT(*) AS c FROM question_attempts").get().c,
    test_sessions: d.prepare("SELECT COUNT(*) AS c FROM test_sessions").get().c,
  };
  d.close();
  return { integrity, fkErrors, counts };
}

const stats = inspectDb(backupPath);
const sizeBytes = fs.statSync(backupPath).size;

if (stats.integrity !== "ok" || stats.fkErrors !== 0) {
  console.error("[backup-db] Backup verification FAILED:", stats);
  process.exit(1);
}

let restoreCheck = null;
if (verifyRestore) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "examprep-restore-test-"));
  const restoredPath = path.join(tmpDir, "restored.db");
  try {
    fs.copyFileSync(backupPath, restoredPath);
    const liveStats = inspectDb(dbPath);
    const restoredStats = inspectDb(restoredPath);
    const matches =
      restoredStats.integrity === "ok" &&
      restoredStats.fkErrors === 0 &&
      JSON.stringify(liveStats.counts) === JSON.stringify(restoredStats.counts);
    restoreCheck = { ok: matches, restoredCounts: restoredStats.counts };
    if (!matches) {
      console.error("[backup-db] Restore verification mismatch:", { live: liveStats.counts, restored: restoredStats.counts });
      process.exit(1);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

console.log(
  JSON.stringify(
    {
      status: "ok",
      backupPath,
      sizeBytes,
      integrity: stats.integrity,
      fkErrors: stats.fkErrors,
      counts: stats.counts,
      restoreCheck,
    },
    null,
    2
  )
);
