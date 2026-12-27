import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { wouldCreateCycle } from "@/lib/algorithms/dag";
import { createEdgeSchema } from "@/lib/validation";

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
  const parsed = createEdgeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { prerequisiteId, conceptId, weight, rationale } = parsed.data;
  if (prerequisiteId === conceptId) {
    return NextResponse.json({ error: "A concept cannot be its own prerequisite." }, { status: 400 });
  }

  const db = getDb();
  const prereqExists = db.prepare("SELECT id FROM concepts WHERE id = ?").get(prerequisiteId);
  const conceptExists = db.prepare("SELECT id FROM concepts WHERE id = ?").get(conceptId);
  if (!prereqExists || !conceptExists) {
    return NextResponse.json({ error: "Prerequisite or target concept not found." }, { status: 400 });
  }

  const existingEdges = db.prepare("SELECT prerequisite_id, concept_id FROM concept_edges").all() as Array<{
    prerequisite_id: number;
    concept_id: number;
  }>;
  if (wouldCreateCycle(existingEdges, prerequisiteId, conceptId)) {
    return NextResponse.json({ error: "Adding this dependency would create a cycle in the Concept DAG." }, { status: 409 });
  }

  const res = db
    .prepare(
      `INSERT INTO concept_edges (prerequisite_id, concept_id, weight, rationale)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(prerequisite_id, concept_id) DO UPDATE SET weight = excluded.weight, rationale = excluded.rationale`
    )
    .run(prerequisiteId, conceptId, weight, rationale);

  return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
}
