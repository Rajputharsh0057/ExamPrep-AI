import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { difficultyToB } from "@/lib/format";
import { createQuestionSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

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
  const db = getDb();
  const res = db
    .prepare(
      `INSERT INTO questions (
         exam_id, subject_id, topic_id, concept_id, source_type, year, shift,
         question_type, difficulty, difficulty_b, marks, negative_marks,
         stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json, external_key, created_by
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.examId, d.subjectId, d.topicId, d.conceptId, d.sourceType, d.year ?? null, d.shift,
      d.questionType, d.difficulty, difficultyToB(d.difficulty), d.marks, d.negativeMarks,
      d.stem, JSON.stringify(d.options), JSON.stringify(d.correctAnswer), d.explanation, d.patternTag,
      JSON.stringify(d.tags), d.externalKey ?? null, admin.id
    );

  return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
}
