import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAiConfigured, getGeminiModel } from "@/lib/env";

export async function GET() {
  try {
    const db = getDb();
    const version = (db.prepare("SELECT value FROM schema_meta WHERE key = 'version'").get() as { value: string } | undefined)?.value ?? "unknown";
    const exams = (db.prepare("SELECT COUNT(*) AS c FROM exams").get() as { c: number }).c;
    const questions = (db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number }).c;
    const concepts = (db.prepare("SELECT COUNT(*) AS c FROM concepts").get() as { c: number }).c;

    return NextResponse.json({
      status: "ok",
      database: "sqlite",
      schemaVersion: version,
      counts: { exams, questions, concepts },
      aiTutor: {
        configured: isAiConfigured(),
        model: isAiConfigured() ? getGeminiModel() : null,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[health]", err);
    return NextResponse.json({ status: "error", error: "Database connectivity check failed" }, { status: 500 });
  }
}
