import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { difficultyToB, safeJsonParse } from "@/lib/format";
import { createQuestionSchema } from "@/lib/validation";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await context.params;
  const qid = Number(id);
  if (!Number.isInteger(qid) || qid <= 0) {
    return NextResponse.json({ error: "Invalid question id" }, { status: 400 });
  }

  const db = getDb();
  const row = db.prepare("SELECT * FROM questions WHERE id = ?").get(qid) as Record<string, unknown> | undefined;
  if (!row) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  return NextResponse.json({
    question: {
      ...row,
      options: safeJsonParse<string[]>(row.options_json as string, []),
      correctAnswer: safeJsonParse(row.correct_answer_json as string, null),
      tags: safeJsonParse<string[]>(row.tags_json as string, []),
    },
  });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await context.params;
  const qid = Number(id);
  if (!Number.isInteger(qid) || qid <= 0) {
    return NextResponse.json({ error: "Invalid question id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const d = parsed.data;
  const verificationStatus =
    d.sourceType === "pyq" && d.sourceUrl
      ? "verified_official"
      : d.sourceType === "practice"
        ? "ai_practice"
        : "sample_unverified";
  const sourceNote =
    d.sourceNote ||
    (d.sourceType === "sample"
      ? "ExamPrep AI starter sample question — NOT an official past exam paper."
      : d.sourceType === "practice"
        ? "AI-generated practice question — NOT an official past exam paper."
        : "");

  const db = getDb();
  try {
    const res = db
      .prepare(
        `UPDATE questions SET
           exam_id = ?, subject_id = ?, topic_id = ?, concept_id = ?,
           source_type = ?, source_note = ?, source_url = ?, verification_status = ?,
           year = ?, shift = ?, question_type = ?, difficulty = ?, difficulty_b = ?,
           marks = ?, negative_marks = ?, stem = ?, options_json = ?, correct_answer_json = ?,
           explanation = ?, pattern_tag = ?, tags_json = ?, external_key = ?,
           updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(
        d.examId, d.subjectId, d.topicId, d.conceptId,
        d.sourceType, sourceNote, d.sourceUrl, verificationStatus,
        d.year ?? null, d.shift, d.questionType, d.difficulty, difficultyToB(d.difficulty),
        d.marks, d.negativeMarks, d.stem, JSON.stringify(d.options), JSON.stringify(d.correctAnswer),
        d.explanation, d.patternTag, JSON.stringify(d.tags), d.externalKey ?? null,
        qid
      );

    if (res.changes === 0) return NextResponse.json({ error: "Question not found" }, { status: 404 });
    return NextResponse.json({ ok: true, id: qid });
  } catch (err) {
    if (err instanceof Error && /UNIQUE constraint failed.*external_key/i.test(err.message)) {
      return NextResponse.json({ error: "Another question already uses this externalKey." }, { status: 409 });
    }
    if (err instanceof Error && /FOREIGN KEY constraint failed/i.test(err.message)) {
      return NextResponse.json({ error: "Invalid examId, subjectId, topicId, or conceptId reference." }, { status: 400 });
    }
    throw err;
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await context.params;
  const qid = Number(id);
  if (!Number.isInteger(qid) || qid <= 0) {
    return NextResponse.json({ error: "Invalid question id" }, { status: 400 });
  }
  const db = getDb();
  const res = db.prepare("DELETE FROM questions WHERE id = ?").run(qid);
  if (res.changes === 0) return NextResponse.json({ error: "Question not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
