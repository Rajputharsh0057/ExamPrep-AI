import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { rankAdaptiveCandidates } from "@/lib/algorithms/irt";
import { getConceptMasteryMap } from "@/lib/practice";
import { adaptiveNextSchema } from "@/lib/validation";
import { safeJsonParse } from "@/lib/format";

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = adaptiveNextSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const { examId, subjectId, respectPrereqs, excludeQuestionIds } = parsed.data;

  const abilityRow = (subjectId
    ? db.prepare("SELECT theta, samples FROM student_ability WHERE user_id = ? AND scope_type = 'subject' AND scope_id = ?").get(user.id, subjectId)
    : db.prepare("SELECT theta, samples FROM student_ability WHERE user_id = ? AND scope_type = 'exam' AND scope_id = ?").get(user.id, examId)) as
    | { theta: number; samples: number }
    | undefined;
  const theta = abilityRow?.theta ?? 0;

  const conds: string[] = ["q.exam_id = ?"];
  const params: Array<number> = [examId];
  if (subjectId) {
    conds.push("q.subject_id = ?");
    params.push(subjectId);
  }
  if (excludeQuestionIds.length > 0) {
    conds.push(`q.id NOT IN (${excludeQuestionIds.map(() => "?").join(",")})`);
    params.push(...excludeQuestionIds);
  }

  const rows = db
    .prepare(
      `SELECT q.id, q.concept_id, q.difficulty_b, q.difficulty, q.year, q.shift, q.stem,
              q.options_json, q.pattern_tag, q.marks, q.negative_marks, q.question_type,
              t.weightage_hint, t.name AS topic_name, s.name AS subject_name, c.name AS concept_name,
              (SELECT COUNT(*) FROM question_attempts qa WHERE qa.user_id = ? AND qa.question_id = q.id) AS recent_attempts,
              (SELECT qa.is_correct FROM question_attempts qa WHERE qa.user_id = ? AND qa.question_id = q.id ORDER BY qa.id DESC LIMIT 1) AS last_is_correct
       FROM questions q
       JOIN topics t ON t.id = q.topic_id
       JOIN subjects s ON s.id = q.subject_id
       JOIN concepts c ON c.id = q.concept_id
       WHERE ${conds.join(" AND ")}`
    )
    .all(user.id, user.id, ...params) as Array<{
    id: number;
    concept_id: number;
    difficulty_b: number;
    weightage_hint: number;
    recent_attempts: number;
    last_is_correct: number | null;
    options_json: string;
    [k: string]: unknown;
  }>;

  if (rows.length === 0) {
    return NextResponse.json({ done: true, question: null, theta });
  }

  const masteryMap = getConceptMasteryMap(user.id);
  const edges = db.prepare("SELECT prerequisite_id, concept_id FROM concept_edges").all() as Array<{
    prerequisite_id: number;
    concept_id: number;
  }>;
  const prereqsByConcept = new Map<number, number[]>();
  for (const e of edges) {
    const arr = prereqsByConcept.get(e.concept_id) ?? [];
    arr.push(e.prerequisite_id);
    prereqsByConcept.set(e.concept_id, arr);
  }

  const candidates = rows.map((r) => {
    const prereqs = prereqsByConcept.get(r.concept_id) ?? [];
    // If student hasn't practiced a prerequisite yet, treat as ready to avoid deadlock
    const prereqsReady = prereqs.every((pid) => {
      const m = masteryMap.get(pid);
      return m === undefined || m >= 0.5;
    });
    return {
      id: r.id,
      concept_id: r.concept_id,
      difficulty_b: r.difficulty_b,
      weightage_hint: r.weightage_hint,
      prereqs_ready: prereqsReady,
      recent_attempts: r.recent_attempts,
      last_was_correct: r.last_is_correct === null ? null : r.last_is_correct === 1,
    };
  });

  const ranked = rankAdaptiveCandidates(theta, candidates, respectPrereqs);
  const best = ranked[0];
  const chosen = rows.find((r) => r.id === best.id)!;

  return NextResponse.json({
    done: false,
    theta,
    selection: {
      ...best,
      conceptMastery: masteryMap.has(chosen.concept_id) ? Number(masteryMap.get(chosen.concept_id)!.toFixed(3)) : null,
    },
    question: {
      id: chosen.id,
      concept_id: chosen.concept_id,
      concept_name: chosen.concept_name,
      topic_name: chosen.topic_name,
      subject_name: chosen.subject_name,
      difficulty: chosen.difficulty,
      difficulty_b: chosen.difficulty_b,
      year: chosen.year,
      shift: chosen.shift,
      pattern_tag: chosen.pattern_tag,
      question_type: chosen.question_type,
      marks: chosen.marks,
      negative_marks: chosen.negative_marks,
      stem: chosen.stem,
      options: safeJsonParse<string[]>(chosen.options_json, []),
    },
  });
}
