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
  let res;
  try {
    res = db
      .prepare(
        `INSERT INTO questions (
           exam_id, subject_id, topic_id, concept_id, source_type, source_note, source_url, verification_status, year, shift,
           question_type, difficulty, difficulty_b, marks, negative_marks,
           stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json, external_key, created_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.examId, d.subjectId, d.topicId, d.conceptId, d.sourceType, sourceNote, d.sourceUrl, verificationStatus, d.year ?? null, d.shift,
        d.questionType, d.difficulty, difficultyToB(d.difficulty), d.marks, d.negativeMarks,
        d.stem, JSON.stringify(d.options), JSON.stringify(d.correctAnswer), d.explanation, d.patternTag,
        JSON.stringify(d.tags), d.externalKey ?? null, admin.id
      );
  } catch (err) {
    if (err instanceof Error && /UNIQUE constraint failed.*external_key/i.test(err.message)) {
      return NextResponse.json(
        { error: "A question with this externalKey already exists." },
        { status: 409 }
      );
    }
    if (err instanceof Error && /FOREIGN KEY constraint failed/i.test(err.message)) {
      return NextResponse.json(
        { error: "Invalid examId, subjectId, topicId, or conceptId reference." },
        { status: 400 }
      );
    }
    throw err;
  }

  return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
}
