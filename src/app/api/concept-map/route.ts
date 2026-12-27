import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { computeTopologicalLayers, findWeakPrerequisites } from "@/lib/algorithms/dag";

export async function GET(req: NextRequest) {
  const db = getDb();
  const user = await getSessionUser();
  const examIdParam = Number(req.nextUrl.searchParams.get("examId") || "0");
  const examId = examIdParam || user?.target_exam_id || (db.prepare("SELECT id FROM exams ORDER BY id ASC LIMIT 1").get() as { id: number } | undefined)?.id || 0;

  const exam = db.prepare("SELECT id, name, short_name FROM exams WHERE id = ?").get(examId);
  if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });

  const nodesRaw = db
    .prepare(
      `SELECT c.id, c.slug, c.name, c.summary, c.formula_notes, c.difficulty_level,
              t.id AS topic_id, t.name AS topic_name,
              s.id AS subject_id, s.name AS subject_name,
              (SELECT COUNT(*) FROM questions q WHERE q.concept_id = c.id) AS question_count,
              ${user ? "COALESCE(cm.mastery_score, 0)" : "0"} AS mastery_score,
              ${user ? "COALESCE(cm.attempts_count, 0)" : "0"} AS attempts_count
       FROM concepts c
       JOIN topics t ON t.id = c.topic_id
       JOIN subjects s ON s.id = t.subject_id
       ${user ? "LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = ?" : ""}
       WHERE s.exam_id = ?
       ORDER BY s.sort_order ASC, t.sort_order ASC, c.id ASC`
    )
    .all(...(user ? [user.id, examId] : [examId])) as Array<{
    id: number;
    slug: string;
    name: string;
    summary: string;
    formula_notes: string;
    difficulty_level: number;
    topic_id: number;
    topic_name: string;
    subject_id: number;
    subject_name: string;
    question_count: number;
    mastery_score: number;
    attempts_count: number;
  }>;

  const idSet = new Set(nodesRaw.map((n) => n.id));
  const edgesRaw = db
    .prepare(
      `SELECT id, prerequisite_id, concept_id, weight, rationale
       FROM concept_edges`
    )
    .all() as Array<{ id: number; prerequisite_id: number; concept_id: number; weight: number; rationale: string }>;

  const edges = edgesRaw.filter((e) => idSet.has(e.prerequisite_id) && idSet.has(e.concept_id));
  const { order, depthById, hasCycle } = computeTopologicalLayers(
    nodesRaw.map((n) => n.id),
    edges
  );

  const nodesById = new Map(nodesRaw.map((n) => [n.id, { id: n.id, name: n.name, mastery: n.mastery_score }]));

  const nodes = nodesRaw.map((n) => {
    const weakPrereqs = findWeakPrerequisites(n.id, nodesById, edges, 0.6);
    const prerequisites = edges.filter((e) => e.concept_id === n.id).map((e) => ({ id: e.prerequisite_id, name: nodesById.get(e.prerequisite_id)?.name ?? "", rationale: e.rationale }));
    const dependents = edges.filter((e) => e.prerequisite_id === n.id).map((e) => ({ id: e.concept_id, name: nodesById.get(e.concept_id)?.name ?? "" }));

    return {
      ...n,
      depth: depthById.get(n.id) ?? 0,
      weakPrerequisites: weakPrereqs,
      prerequisites,
      dependents,
      readiness: weakPrereqs.length === 0 ? "ready" : "foundation_gap",
    };
  });

  return NextResponse.json({
    exam,
    hasCycle,
    topologicalOrder: order,
    nodes,
    edges,
  });
}
