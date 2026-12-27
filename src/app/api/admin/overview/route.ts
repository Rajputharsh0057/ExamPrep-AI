import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getGeminiModel, isAiConfigured } from "@/lib/env";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const db = getDb();
  const counts = {
    users: (db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number }).c,
    admins: (db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get() as { c: number }).c,
    students: (db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get() as { c: number }).c,
    exams: (db.prepare("SELECT COUNT(*) AS c FROM exams").get() as { c: number }).c,
    subjects: (db.prepare("SELECT COUNT(*) AS c FROM subjects").get() as { c: number }).c,
    topics: (db.prepare("SELECT COUNT(*) AS c FROM topics").get() as { c: number }).c,
    concepts: (db.prepare("SELECT COUNT(*) AS c FROM concepts").get() as { c: number }).c,
    edges: (db.prepare("SELECT COUNT(*) AS c FROM concept_edges").get() as { c: number }).c,
    questions: (db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number }).c,
    sampleQuestions: (db.prepare("SELECT COUNT(*) AS c FROM questions WHERE source_type = 'sample'").get() as { c: number }).c,
    officialPyqs: (db.prepare("SELECT COUNT(*) AS c FROM questions WHERE source_type = 'pyq'").get() as { c: number }).c,
    papers: (db.prepare("SELECT COUNT(*) AS c FROM exam_papers").get() as { c: number }).c,
    attempts: (db.prepare("SELECT COUNT(*) AS c FROM question_attempts").get() as { c: number }).c,
    submittedTests: (db.prepare("SELECT COUNT(*) AS c FROM test_sessions WHERE status IN ('submitted','expired')").get() as { c: number }).c,
  };

  return NextResponse.json({
    counts,
    aiTutor: {
      configured: isAiConfigured(),
      model: getGeminiModel(),
    },
  });
}
