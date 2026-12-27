import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = getDb();
  const examId = Number(req.nextUrl.searchParams.get("examId") || "0");
  const slug = (req.nextUrl.searchParams.get("slug") || "").trim();

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (examId > 0) {
    conditions.push("ops.exam_id = ?");
    params.push(examId);
  }
  if (slug) {
    conditions.push("e.slug = ?");
    params.push(slug);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const sources = db
    .prepare(
      `SELECT ops.id, ops.exam_id, e.slug AS exam_slug, e.short_name AS exam_name,
              ops.year, ops.session_label, ops.title, ops.authority, ops.resource_type,
              ops.official_url, ops.verification_status, ops.notes, ops.checked_at
       FROM official_pyq_sources ops
       JOIN exams e ON e.id = ops.exam_id
       ${where}
       ORDER BY e.id ASC, ops.year DESC, ops.id ASC`
    )
    .all(...params);

  const countWhere = examId > 0 ? "WHERE e.id = ?" : slug ? "WHERE e.slug = ?" : "";
  const countParams: Array<string | number> = examId > 0 ? [examId] : slug ? [slug] : [];

  const breakdown = db
    .prepare(
      `SELECT e.id AS exam_id, e.slug AS exam_slug, e.short_name AS exam_name,
              SUM(CASE WHEN q.verification_status = 'verified_official' THEN 1 ELSE 0 END) AS verified_official,
              SUM(CASE WHEN q.verification_status = 'sample_unverified' THEN 1 ELSE 0 END) AS sample_unverified,
              SUM(CASE WHEN q.verification_status = 'ai_practice' THEN 1 ELSE 0 END) AS ai_practice,
              COUNT(q.id) AS total
       FROM exams e
       LEFT JOIN questions q ON q.exam_id = e.id
       ${countWhere}
       GROUP BY e.id
       ORDER BY e.id ASC`
    )
    .all(...countParams);

  return NextResponse.json({ sources, breakdown });
}
