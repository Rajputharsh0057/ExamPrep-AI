import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const db = getDb();
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.created_at, e.short_name AS target_exam,
              (SELECT COUNT(*) FROM question_attempts qa WHERE qa.user_id = u.id) AS attempts_count,
              (SELECT COUNT(*) FROM test_sessions ts WHERE ts.user_id = u.id AND ts.status IN ('submitted','expired')) AS tests_count
       FROM users u
       LEFT JOIN exams e ON e.id = u.target_exam_id
       ORDER BY u.id DESC
       LIMIT 200`
    )
    .all();

  return NextResponse.json({ users });
}
