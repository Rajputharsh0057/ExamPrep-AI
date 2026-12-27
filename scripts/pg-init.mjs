import fs from "node:fs";
import path from "node:path";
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

async function main() {
  loadEnvLocalIfMissing();
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error("[pg:init] DATABASE_URL is not set. Add your Neon PostgreSQL URL to .env.local or environment variables.");
    process.exit(1);
  }

  const schemaPath = path.resolve(process.cwd(), "db", "schema.postgres.sql");
  if (!fs.existsSync(schemaPath)) {
    console.error(`[pg:init] Schema file not found: ${schemaPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(schemaPath, "utf8");
  const pool = new Pool({ connectionString: url, ssl: resolveSsl(url), max: 1 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");

    const ver = await client.query("SELECT value FROM schema_meta WHERE key = 'version'");
    const tables = await client.query(
      "SELECT COUNT(*)::int AS c FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'"
    );
    console.log(
      `[pg:init] PostgreSQL schema ready (version=${ver.rows[0]?.value ?? "unknown"}, public_tables=${tables.rows[0]?.c ?? 0}).`
    );
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[pg:init] Failed:", err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
