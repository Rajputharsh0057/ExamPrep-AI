import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { searchQuestions } from "@/lib/search";

export async function GET(req: NextRequest) {
  const db = getDb();
  const user = await getSessionUser();
  const sp = req.nextUrl.searchParams;

  const result = searchQuestions(db, {
    q: sp.get("q") || "",
    examId: Number(sp.get("examId") || "0"),
    subjectId: Number(sp.get("subjectId") || "0"),
    topicId: Number(sp.get("topicId") || "0"),
    conceptId: Number(sp.get("conceptId") || "0"),
    year: Number(sp.get("year") || "0"),
    shift: (sp.get("shift") || "").trim(),
    questionType: (sp.get("questionType") || "").trim(),
    difficulty: (sp.get("difficulty") || "").trim(),
    sourceType: (sp.get("sourceType") || "").trim(),
    verificationStatus: (sp.get("verificationStatus") || "").trim(),
    bookmarkedOnly: sp.get("bookmarked") === "1",
    status: sp.get("status") || "",
    sort: (sp.get("sort") || "latest").trim(),
    page: Math.max(1, Number(sp.get("page") || "1")),
    pageSize: Math.min(50, Math.max(1, Number(sp.get("pageSize") || "12"))),
    userId: user?.id ?? null,
  });

  return NextResponse.json(result);
}
