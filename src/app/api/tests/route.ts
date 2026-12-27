import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb, withTransaction } from "@/lib/db";
import { createTestSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const sessions = db
    .prepare(
      `SELECT ts.*, e.short_name AS exam_name, e.name AS exam_full_name,
              (SELECT COUNT(*) FROM test_items ti WHERE ti.test_session_id = ts.id) AS total_questions
       FROM test_sessions ts
       JOIN exams e ON e.id = ts.exam_id
       WHERE ts.user_id = ?
       ORDER BY ts.id DESC
       LIMIT 50`
    )
    .all(user.id);

  return NextResponse.json({ tests: sessions });
}

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createTestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const exam = db.prepare("SELECT * FROM exams WHERE id = ?").get(parsed.data.examId) as
    | { id: number; short_name: string; default_positive_marks: number; default_negative_marks: number }
    | undefined;
  if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });

  const conditions: string[] = ["q.exam_id = ?"];
  const params: Array<string | number> = [exam.id];

  if (parsed.data.subjectIds && parsed.data.subjectIds.length > 0) {
    conditions.push(`q.subject_id IN (${parsed.data.subjectIds.map(() => "?").join(",")})`);
    params.push(...parsed.data.subjectIds);
  }
  if (parsed.data.topicIds && parsed.data.topicIds.length > 0) {
    conditions.push(`q.topic_id IN (${parsed.data.topicIds.map(() => "?").join(",")})`);
    params.push(...parsed.data.topicIds);
  }
  if (parsed.data.difficulties && parsed.data.difficulties.length > 0) {
    conditions.push(`q.difficulty IN (${parsed.data.difficulties.map(() => "?").join(",")})`);
    params.push(...parsed.data.difficulties);
  }
  if (parsed.data.sourceTypes && parsed.data.sourceTypes.length > 0) {
    conditions.push(`q.source_type IN (${parsed.data.sourceTypes.map(() => "?").join(",")})`);
    params.push(...parsed.data.sourceTypes);
  }
  if (parsed.data.year) {
    conditions.push("q.year = ?");
    params.push(parsed.data.year);
  }

  const available = db
    .prepare(
      `SELECT q.id FROM questions q
       WHERE ${conditions.join(" AND ")}
       ORDER BY RANDOM()
       LIMIT ?`
    )
    .all(...params, parsed.data.questionCount) as Array<{ id: number }>;

  if (available.length === 0) {
    return NextResponse.json(
      { error: "No questions match the selected filters. Adjust subjects, topics, or difficulties." },
      { status: 400 }
    );
  }

  const positiveMarks = parsed.data.positiveMarks ?? exam.default_positive_marks;
  const negativeMarks = parsed.data.negativeMarks ?? exam.default_negative_marks;
  const durationSeconds = parsed.data.durationMinutes * 60;
  const endsAt = new Date(Date.now() + durationSeconds * 1000).toISOString().replace("T", " ").slice(0, 19);
  const title = parsed.data.title || `${exam.short_name} ${parsed.data.mode === "full" ? "Mock Test" : "Practice Test"} (${available.length} Qs)`;

  const testId = withTransaction((tx) => {
    const res = tx
      .prepare(
        `INSERT INTO test_sessions (
           user_id, exam_id, title, mode, config_json, status, duration_seconds,
           positive_marks, negative_marks, ends_at, max_score, unattempted_count
         ) VALUES (?, ?, ?, ?, ?, 'in_progress', ?, ?, ?, ?, ?, ?)`
      )
      .run(
        user.id,
        exam.id,
        title,
        parsed.data.mode,
        JSON.stringify(parsed.data),
        durationSeconds,
        positiveMarks,
        negativeMarks,
        endsAt,
        available.length * positiveMarks,
        available.length
      );

    const sid = Number(res.lastInsertRowid);
    const insItem = tx.prepare(
      `INSERT INTO test_items (test_session_id, question_id, position, status)
       VALUES (?, ?, ?, ?)`
    );
    available.forEach((q, idx) => {
      insItem.run(sid, q.id, idx + 1, idx === 0 ? "not_answered" : "not_visited");
    });
    return sid;
  });

  return NextResponse.json({ id: testId, questionCount: available.length, endsAt }, { status: 201 });
}
