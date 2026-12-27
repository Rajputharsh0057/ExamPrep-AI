import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: node scripts/promote-admin.mjs <registered-email>");
  process.exit(1);
}

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");

const user = db.prepare("SELECT id, email, role FROM users WHERE lower(email) = ?").get(email);
if (!user) {
  console.error(`[admin:promote] No user found with email: ${email}. Register at /register first.`);
  db.close();
  process.exit(1);
}

db.prepare("UPDATE users SET role = 'admin', updated_at = datetime('now') WHERE id = ?").run(user.id);
db.close();
console.log(`[admin:promote] Promoted ${user.email} (id=${user.id}) to role='admin'.`);
