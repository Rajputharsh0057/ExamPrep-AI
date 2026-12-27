import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const examId = Number(req.nextUrl.searchParams.get("examId") || "0") || user.target_exam_id || 0;

  const overall = db
    .prepare("SELECT theta, samples, updated_at FROM student_ability WHERE user_id = ? AND scope_type = 'overall' AND scope_id = 0")
    .get(user.id) as { theta: number; samples: number; updated_at: string } | undefined;

  const examAbility = examId
    ? (db
        .prepare("SELECT theta, samples, updated_at FROM student_ability WHERE user_id = ? AND scope_type = 'exam' AND scope_id = ?")
        .get(user.id, examId) as { theta: number; samples: number; updated_at: string } | undefined)
    : undefined;

  const subjectAbilities = examId
    ? db
        .prepare(
          `SELECT s.id, s.name, COALESCE(sa.theta, 0) AS theta, COALESCE(sa.samples, 0) AS samples
           FROM subjects s
           LEFT JOIN student_ability sa ON sa.user_id = ? AND sa.scope_type = 'subject' AND sa.scope_id = s.id
           WHERE s.exam_id = ?
           ORDER BY s.sort_order ASC`
        )
        .all(user.id, examId)
    : [];

  const trajectory = db
    .prepare(
      `SELECT id, mode, is_correct, theta_after, created_at
       FROM question_attempts
       WHERE user_id = ? AND theta_after IS NOT NULL
       ORDER BY id DESC
       LIMIT 30`
    )
    .all(user.id)
    .reverse();

  return NextResponse.json({
    overall: overall ?? { theta: 0, samples: 0, updated_at: null },
    exam: examAbility ?? { theta: 0, samples: 0, updated_at: null },
    subjects: subjectAbilities,
    trajectory,
  });
}
