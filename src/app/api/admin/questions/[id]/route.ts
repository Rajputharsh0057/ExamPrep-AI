import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";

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
