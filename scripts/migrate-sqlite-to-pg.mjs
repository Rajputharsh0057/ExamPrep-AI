import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const { Pool } = pg;

function loadEnvLocalIfMissing() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

function resolveSsl(connectionString) {
  if (process.env.PGSSLMODE === "disable") return false;
  try {
    const host = new URL(connectionString).hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1") return false;
    return { rejectUnauthorized: true };
  } catch {
    return { rejectUnauthorized: true };
  }
}

function toPgTimestamp(val) {
  if (val === null || val === undefined || val === "") return null;
  const s = String(val).trim();
  if (s.includes("T")) return s.endsWith("Z") || /[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`;
  return `${s.replace(" ", "T")}Z`;
}

function toPgJson(val, fallback) {
  if (val === null || val === undefined || val === "") return JSON.stringify(fallback);
  if (typeof val !== "string") return JSON.stringify(val);
  try {
    JSON.parse(val);
    return val;
  } catch {
    return JSON.stringify(fallback);
  }
}

function toBool(val, nullable = false) {
  if (val === null || val === undefined) return nullable ? null : false;
  return Boolean(Number(val));
}

// Strict FK dependency order (matches all 23 data tables + schema_meta checked separately)
const TABLE_SPECS = [
  {
    name: "exams",
    hasSerialId: true,
    cols: ["id", "slug", "name", "short_name", "category", "description", "total_marks", "duration_minutes", "default_positive_marks", "default_negative_marks", "created_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "users",
    hasSerialId: true,
    cols: ["id", "email", "name", "password_hash", "role", "target_exam_id", "daily_goal_minutes", "exam_date", "created_at", "updated_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at", "updated_at"],
  },
  {
    name: "sessions",
    hasSerialId: true,
    cols: ["id", "user_id", "token_hash", "user_agent", "ip_hash", "expires_at", "created_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["expires_at", "created_at"],
  },
  {
    name: "subjects",
    hasSerialId: true,
    cols: ["id", "exam_id", "slug", "name", "description", "sort_order"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: [],
  },
  {
    name: "topics",
    hasSerialId: true,
    cols: ["id", "subject_id", "slug", "name", "description", "weightage_hint", "sort_order"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: [],
  },
  {
    name: "concepts",
    hasSerialId: true,
    cols: ["id", "topic_id", "slug", "name", "summary", "formula_notes", "difficulty_level", "created_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "concept_edges",
    hasSerialId: true,
    cols: ["id", "prerequisite_id", "concept_id", "weight", "rationale"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: [],
  },
  {
    name: "questions",
    hasSerialId: true,
    cols: [
      "id", "exam_id", "subject_id", "topic_id", "concept_id", "source_type", "source_note", "source_url", "verification_status",
      "year", "shift", "question_type", "difficulty", "difficulty_b", "marks", "negative_marks",
      "stem", "options_json", "correct_answer_json", "explanation", "pattern_tag", "tags_json",
      "external_key", "created_by", "created_at", "updated_at",
    ],
    jsonCols: ["options_json", "correct_answer_json", "tags_json"],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at", "updated_at"],
  },
  {
    name: "test_sessions",
    hasSerialId: true,
    cols: [
      "id", "user_id", "exam_id", "title", "mode", "config_json", "status", "duration_seconds",
      "positive_marks", "negative_marks", "started_at", "ends_at", "submitted_at", "tab_switches",
      "score", "max_score", "accuracy", "correct_count", "wrong_count", "unattempted_count",
    ],
    jsonCols: ["config_json"],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["started_at", "ends_at", "submitted_at"],
  },
  {
    name: "test_items",
    hasSerialId: true,
    cols: ["id", "test_session_id", "question_id", "position", "status", "selected_answer_json", "time_spent_seconds", "is_correct", "marks_awarded", "updated_at"],
    jsonCols: ["selected_answer_json"],
    boolCols: [],
    nullBoolCols: ["is_correct"],
    tsCols: ["updated_at"],
  },
  {
    name: "question_attempts",
    hasSerialId: true,
    cols: [
      "id", "user_id", "question_id", "mode", "test_session_id", "selected_answer_json",
      "is_correct", "marks_awarded", "time_spent_seconds", "confidence", "error_category",
      "reflection_note", "theta_after", "created_at",
    ],
    jsonCols: ["selected_answer_json"],
    boolCols: ["is_correct"],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "bookmarks",
    hasSerialId: false,
    cols: ["user_id", "question_id", "note", "created_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "concept_mastery",
    hasSerialId: false,
    cols: ["user_id", "concept_id", "mastery_score", "attempts_count", "correct_count", "avg_time_seconds", "last_practiced_at", "updated_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["last_practiced_at", "updated_at"],
  },
  {
    name: "student_ability",
    hasSerialId: false,
    cols: ["user_id", "scope_type", "scope_id", "theta", "samples", "updated_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["updated_at"],
  },
  {
    name: "revision_cards",
    hasSerialId: true,
    cols: ["id", "user_id", "card_type", "question_id", "concept_id", "ease_factor", "interval_days", "repetitions", "lapses", "last_quality", "last_reviewed_at", "due_at", "created_at", "updated_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["last_reviewed_at", "due_at", "created_at", "updated_at"],
  },
  {
    name: "revision_logs",
    hasSerialId: true,
    cols: ["id", "card_id", "user_id", "quality", "prev_interval", "next_interval", "prev_ease", "next_ease", "reviewed_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["reviewed_at"],
  },
  {
    name: "tutor_threads",
    hasSerialId: true,
    cols: ["id", "user_id", "title", "exam_id", "question_id", "concept_id", "created_at", "updated_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at", "updated_at"],
  },
  {
    name: "tutor_messages",
    hasSerialId: true,
    cols: ["id", "thread_id", "role", "content", "model", "prompt_tokens", "completion_tokens", "created_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "study_events",
    hasSerialId: true,
    cols: ["id", "user_id", "event_type", "duration_seconds", "meta_json", "created_at"],
    jsonCols: ["meta_json"],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "user_notes",
    hasSerialId: true,
    cols: ["id", "user_id", "exam_id", "concept_id", "question_id", "title", "content", "created_at", "updated_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at", "updated_at"],
  },
  {
    name: "notifications",
    hasSerialId: true,
    cols: ["id", "user_id", "type", "title", "body", "link", "is_read", "created_at"],
    jsonCols: [],
    boolCols: ["is_read"],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "study_sessions",
    hasSerialId: true,
    cols: ["id", "user_id", "exam_id", "label", "duration_seconds", "mode", "completed_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["completed_at"],
  },
  {
    name: "exam_papers",
    hasSerialId: true,
    cols: ["id", "exam_id", "title", "year", "shift", "source_type", "file_name", "file_path", "mime_type", "size_bytes", "uploaded_by", "created_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["created_at"],
  },
  {
    name: "official_pyq_sources",
    hasSerialId: true,
    cols: ["id", "exam_id", "year", "session_label", "title", "authority", "resource_type", "official_url", "verification_status", "notes", "checked_at"],
    jsonCols: [],
    boolCols: [],
    nullBoolCols: [],
    tsCols: ["checked_at"],
  },
];

function parseArgs() {
  const args = process.argv.slice(2);
  let dryRun = false;
  let source = "";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dry-run") dryRun = true;
    else if (args[i] === "--source" && args[i + 1]) source = args[++i];
  }
  if (!source) {
    const backup = path.resolve(process.cwd(), "data", "backup-pre-neon-20261227.db");
    const live = path.resolve(process.cwd(), "data", "examprep.db");
    source = fs.existsSync(backup) ? backup : live;
  } else {
    source = path.resolve(process.cwd(), source);
  }
  return { dryRun, source };
}

function sqliteHasTable(sqliteDb, table) {
  return Boolean(sqliteDb.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table));
}

function sqliteHasColumn(sqliteDb, table, col) {
  const cols = sqliteDb.prepare(`PRAGMA table_info(${table})`).all();
  return cols.some((c) => c.name === col);
}

async function main() {
  loadEnvLocalIfMissing();
  const { dryRun, source } = parseArgs();

  if (!fs.existsSync(source)) {
    console.error(`[migrate] Source SQLite file not found: ${source}`);
    process.exit(1);
  }

  console.log(`[migrate] Mode: ${dryRun ? "DRY-RUN (read-only SQLite check)" : "LIVE SQLite -> PostgreSQL"}`);
  console.log(`[migrate] Source SQLite DB (read-only): ${path.relative(process.cwd(), source)}`);

  const sqlite = new DatabaseSync(source, { readOnly: true });
  const sqliteCounts = {};
  const metaCount = sqlite.prepare("SELECT COUNT(*) AS c FROM schema_meta").get().c;
  sqliteCounts.schema_meta = metaCount;

  const totalSamples = sqlite.prepare("SELECT COUNT(*) AS c FROM questions WHERE source_type = 'sample'").get().c;
  const totalQuestions = sqlite.prepare("SELECT COUNT(*) AS c FROM questions").get().c;

  for (const spec of TABLE_SPECS) {
    if (!sqliteHasTable(sqlite, spec.name)) {
      sqliteCounts[spec.name] = 0;
      continue;
    }
    const row = sqlite.prepare(`SELECT COUNT(*) AS c FROM ${spec.name}`).get();
    sqliteCounts[spec.name] = row.c;
  }

  if (dryRun) {
    console.log("\nTable                    | SQLite rows");
    console.log("-------------------------+------------");
    console.log(`${"schema_meta".padEnd(24)} | ${String(sqliteCounts.schema_meta).padStart(11)}`);
    for (const spec of TABLE_SPECS) {
      console.log(`${spec.name.padEnd(24)} | ${String(sqliteCounts[spec.name]).padStart(11)}`);
    }
    console.log(`\n[migrate] Question source check: ${totalSamples}/${totalQuestions} labeled 'sample'.`);
    console.log("[migrate] Dry-run complete. No data was modified and no PostgreSQL connection was attempted.");
    sqlite.close();
    return;
  }

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    sqlite.close();
    console.error("[migrate] DATABASE_URL is not configured. Add your Neon PostgreSQL URL to .env.local first.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString: url, ssl: resolveSsl(url), max: 1 });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const spec of TABLE_SPECS) {
      if (!sqliteHasTable(sqlite, spec.name)) {
        continue;
      }
      const existingCols = spec.cols.filter((c) => sqliteHasColumn(sqlite, spec.name, c));
      const selectSql = `SELECT ${existingCols.join(", ")} FROM ${spec.name}`;
      const rows = sqlite.prepare(selectSql).all();

      const placeholders = spec.cols.map((col, idx) => {
        const p = `$${idx + 1}`;
        return spec.jsonCols.includes(col) ? `${p}::jsonb` : p;
      });
      const insertSql = `INSERT INTO ${spec.name} (${spec.cols.join(", ")}) VALUES (${placeholders.join(", ")}) ON CONFLICT DO NOTHING`;

      for (const row of rows) {
        const values = spec.cols.map((col) => {
          const raw = existingCols.includes(col) ? row[col] : null;
          if (spec.jsonCols.includes(col)) {
            if (col === "selected_answer_json" && (raw === null || raw === undefined)) return null;
            const fallback = col === "options_json" || col === "tags_json" ? [] : col === "config_json" || col === "meta_json" ? {} : null;
            return toPgJson(raw, fallback);
          }
          if (spec.boolCols.includes(col)) return toBool(raw, false);
          if (spec.nullBoolCols.includes(col)) return toBool(raw, true);
          if (spec.tsCols.includes(col)) return toPgTimestamp(raw);
          if (col === "source_note" && (raw === null || raw === undefined)) return "";
          if (col === "source_url" && (raw === null || raw === undefined)) return "";
          if (col === "verification_status" && (raw === null || raw === undefined)) {
            if (spec.name === "questions") {
              if (row.source_type === "pyq" && row.source_url) return "verified_official";
              if (row.source_type === "practice") return "ai_practice";
              return "sample_unverified";
            }
            return "pdf_only_not_extracted";
          }
          return raw === undefined ? null : raw;
        });
        await client.query(insertSql, values);
      }

      if (spec.hasSerialId) {
        await client.query(
          `SELECT setval(
             pg_get_serial_sequence('${spec.name}', 'id'),
             COALESCE((SELECT MAX(id) FROM ${spec.name}), 1),
             (SELECT COUNT(*) FROM ${spec.name}) > 0
           )`
        );
      }
    }

    await client.query("COMMIT");

    console.log("\nTable                    | SQLite | PostgreSQL | Status");
    console.log("-------------------------+--------+------------+-------");
    let allMatch = true;

    const pgMeta = (await client.query("SELECT COUNT(*)::int AS c FROM schema_meta")).rows[0].c;
    console.log(`${"schema_meta".padEnd(24)} | ${String(sqliteCounts.schema_meta).padStart(6)} | ${String(pgMeta).padStart(10)} | INFO`);

    for (const spec of TABLE_SPECS) {
      const pgCount = (await client.query(`SELECT COUNT(*)::int AS c FROM ${spec.name}`)).rows[0].c;
      const ok = pgCount === sqliteCounts[spec.name];
      if (!ok) allMatch = false;
      console.log(
        `${spec.name.padEnd(24)} | ${String(sqliteCounts[spec.name]).padStart(6)} | ${String(pgCount).padStart(10)} | ${ok ? "MATCH" : "MISMATCH"}`
      );
    }

    const pgSamples = (await client.query("SELECT COUNT(*)::int AS c FROM questions WHERE source_type = 'sample'")).rows[0].c;
    console.log(`\n[migrate] Sample question integrity check: SQLite=${totalSamples}, PostgreSQL=${pgSamples}.`);

    if (!allMatch) {
      console.error("[migrate] ERROR: One or more table counts did not match!");
      process.exitCode = 1;
    } else {
      console.log("[migrate] SUCCESS: All 23 data tables migrated with exact row-count parity and sequences synced.");
    }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[migrate] Migration rolled back due to error:", err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  } finally {
    sqlite.close();
    client.release();
    await pool.end();
  }
}

main();
