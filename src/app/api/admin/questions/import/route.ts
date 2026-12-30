import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { csvTextToQuestionInputs } from "@/lib/csv";
import { difficultyToB } from "@/lib/format";
import { createQuestionSchema } from "@/lib/validation";

const importSchema = z.object({
  questions: z.array(createQuestionSchema).min(1).max(200),
});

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

  let candidateQuestions: unknown = body;
  if (body && typeof body === "object" && "format" in body && (body as { format?: string }).format === "csv") {
    const csvText = String((body as { csv?: unknown }).csv ?? "");
    try {
      candidateQuestions = { questions: csvTextToQuestionInputs(csvText) };
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid CSV payload" },
        { status: 400 }
      );
    }
  }

  const parsed = importSchema.safeParse(candidateQuestions);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid import payload", issues: parsed.error.issues.slice(0, 5) },
      { status: 400 }
    );
  }

  let inserted = 0;
  let skipped = 0;
  try {
    withTransaction((db) => {
      const stmt = db.prepare(
        `INSERT INTO questions (
           exam_id, subject_id, topic_id, concept_id, source_type, source_note, source_url, verification_status, year, shift,
           question_type, difficulty, difficulty_b, marks, negative_marks,
           stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json, external_key, created_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(external_key) DO NOTHING`
      );
      for (const d of parsed.data.questions) {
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
        const res = stmt.run(
          d.examId, d.subjectId, d.topicId, d.conceptId, d.sourceType, sourceNote, d.sourceUrl, verificationStatus, d.year ?? null, d.shift,
          d.questionType, d.difficulty, difficultyToB(d.difficulty), d.marks, d.negativeMarks,
          d.stem, JSON.stringify(d.options), JSON.stringify(d.correctAnswer), d.explanation, d.patternTag,
          JSON.stringify(d.tags), d.externalKey ?? null, admin.id
        );
        if (res.changes > 0) inserted++;
        else skipped++;
      }
    });
  } catch (err) {
    if (err instanceof Error && /FOREIGN KEY constraint failed/i.test(err.message)) {
      return NextResponse.json(
        { error: "One or more rows reference an invalid examId, subjectId, topicId, or conceptId." },
        { status: 400 }
      );
    }
    throw err;
  }

  return NextResponse.json({ inserted, skipped }, { status: 201 });
}
