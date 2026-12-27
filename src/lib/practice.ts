import { getDb, withTransaction } from "./db";
import { checkAnswerCorrect, type QuestionType } from "./algorithms/scoring";
import { updateItemDifficulty, updateMastery, updateTheta } from "./algorithms/irt";

export interface RecordAttemptInput {
  userId: number;
  questionId: number;
  mode: "pyq" | "mock" | "adaptive" | "revision";
  testSessionId?: number | null;
  selectedAnswer: number | number[] | string;
  timeSpentSeconds: number;
  confidence?: number;
  errorCategory?: "none" | "concept_gap" | "silly_mistake" | "time_pressure" | "guess";
  reflectionNote?: string;
  positiveMarksOverride?: number;
  negativeMarksOverride?: number;
}

export interface RecordAttemptResult {
  attemptId: number;
  isCorrect: boolean;
  marksAwarded: number;
  correctAnswer: number | number[] | string;
  explanation: string;
  thetaAfter: number;
  masteryAfter: number;
  scheduledRevision: boolean;
}

export function recordQuestionAttempt(input: RecordAttemptInput): RecordAttemptResult {
  return withTransaction((db) => {
    const q = db
      .prepare(
        `SELECT id, exam_id, subject_id, topic_id, concept_id, question_type, difficulty_b,
                marks, negative_marks, correct_answer_json, explanation
         FROM questions WHERE id = ?`
      )
      .get(input.questionId) as
      | {
          id: number;
          exam_id: number;
          subject_id: number;
          topic_id: number;
          concept_id: number;
          question_type: QuestionType;
          difficulty_b: number;
          marks: number;
          negative_marks: number;
          correct_answer_json: string;
          explanation: string;
        }
      | undefined;

    if (!q) {
      throw new Error("QUESTION_NOT_FOUND");
    }

    const isCorrect = checkAnswerCorrect(q.question_type, q.correct_answer_json, input.selectedAnswer);
    const pos = input.positiveMarksOverride ?? q.marks;
    const neg = input.negativeMarksOverride ?? q.negative_marks;
    const marksAwarded = isCorrect ? pos : -neg;
    const confidence = input.confidence ?? 2;
    const errorCategory = isCorrect ? "none" : input.errorCategory ?? "concept_gap";

    // Update student ability theta (overall, exam, subject)
    const getAbility = (scopeType: "overall" | "exam" | "subject", scopeId: number) => {
      const row = db
        .prepare("SELECT theta, samples FROM student_ability WHERE user_id = ? AND scope_type = ? AND scope_id = ?")
        .get(input.userId, scopeType, scopeId) as { theta: number; samples: number } | undefined;
      return row ?? { theta: 0.0, samples: 0 };
    };
    const saveAbility = (scopeType: "overall" | "exam" | "subject", scopeId: number, theta: number, samples: number) => {
      db.prepare(
        `INSERT INTO student_ability (user_id, scope_type, scope_id, theta, samples, updated_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(user_id, scope_type, scope_id) DO UPDATE SET
           theta = excluded.theta, samples = excluded.samples, updated_at = datetime('now')`
      ).run(input.userId, scopeType, scopeId, theta, samples);
    };

    const overall = getAbility("overall", 0);
    const nextOverallTheta = updateTheta(overall.theta, q.difficulty_b, isCorrect, overall.samples);
    saveAbility("overall", 0, nextOverallTheta, overall.samples + 1);

    const examAb = getAbility("exam", q.exam_id);
    const nextExamTheta = updateTheta(examAb.theta, q.difficulty_b, isCorrect, examAb.samples);
    saveAbility("exam", q.exam_id, nextExamTheta, examAb.samples + 1);

    const subjAb = getAbility("subject", q.subject_id);
    const nextSubjTheta = updateTheta(subjAb.theta, q.difficulty_b, isCorrect, subjAb.samples);
    saveAbility("subject", q.subject_id, nextSubjTheta, subjAb.samples + 1);

    // Calibrate item difficulty slightly with real attempt
    const nextB = updateItemDifficulty(q.difficulty_b, subjAb.theta, isCorrect);
    db.prepare("UPDATE questions SET difficulty_b = ? WHERE id = ?").run(nextB, q.id);

    // Update concept mastery
    const prevMastery = db
      .prepare("SELECT mastery_score, attempts_count, correct_count, avg_time_seconds FROM concept_mastery WHERE user_id = ? AND concept_id = ?")
      .get(input.userId, q.concept_id) as
      | { mastery_score: number; attempts_count: number; correct_count: number; avg_time_seconds: number }
      | undefined;

    const prevCount = prevMastery?.attempts_count ?? 0;
    const prevScore = prevMastery?.mastery_score ?? 0.4;
    const prevCorrect = prevMastery?.correct_count ?? 0;
    const prevAvgTime = prevMastery?.avg_time_seconds ?? 0;
    const masteryAfter = updateMastery(prevScore, prevCount, isCorrect, confidence);
    const newCount = prevCount + 1;
    const newAvgTime = Number(((prevAvgTime * prevCount + input.timeSpentSeconds) / newCount).toFixed(2));

    db.prepare(
      `INSERT INTO concept_mastery (user_id, concept_id, mastery_score, attempts_count, correct_count, avg_time_seconds, last_practiced_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
       ON CONFLICT(user_id, concept_id) DO UPDATE SET
         mastery_score = excluded.mastery_score,
         attempts_count = excluded.attempts_count,
         correct_count = excluded.correct_count,
         avg_time_seconds = excluded.avg_time_seconds,
         last_practiced_at = datetime('now'),
         updated_at = datetime('now')`
    ).run(input.userId, q.concept_id, masteryAfter, newCount, prevCorrect + (isCorrect ? 1 : 0), newAvgTime);

    // Persist attempt
    const insertRes = db
      .prepare(
        `INSERT INTO question_attempts (
           user_id, question_id, mode, test_session_id, selected_answer_json,
           is_correct, marks_awarded, time_spent_seconds, confidence,
           error_category, reflection_note, theta_after
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.userId,
        q.id,
        input.mode,
        input.testSessionId ?? null,
        JSON.stringify(input.selectedAnswer),
        isCorrect ? 1 : 0,
        marksAwarded,
        input.timeSpentSeconds,
        confidence,
        errorCategory,
        input.reflectionNote ?? "",
        nextExamTheta
      );

    // Auto-enqueue wrong answers into SM-2 Smart Revision queue
    let scheduledRevision = false;
    if (!isCorrect) {
      const existingCard = db
        .prepare("SELECT id FROM revision_cards WHERE user_id = ? AND card_type = 'question' AND question_id = ?")
        .get(input.userId, q.id) as { id: number } | undefined;
      if (!existingCard) {
        db.prepare(
          `INSERT INTO revision_cards (user_id, card_type, question_id, due_at)
           VALUES (?, 'question', ?, datetime('now'))`
        ).run(input.userId, q.id);
        scheduledRevision = true;
      } else {
        db.prepare(
          `UPDATE revision_cards SET due_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
        ).run(existingCard.id);
        scheduledRevision = true;
      }
    }

    // Study activity log for consistency heatmap
    db.prepare(
      `INSERT INTO study_events (user_id, event_type, duration_seconds, meta_json)
       VALUES (?, ?, ?, ?)`
    ).run(
      input.userId,
      `attempt_${input.mode}`,
      input.timeSpentSeconds,
      JSON.stringify({ questionId: q.id, isCorrect })
    );

    const correctAnswer = JSON.parse(q.correct_answer_json) as number | number[] | string;
    return {
      attemptId: Number(insertRes.lastInsertRowid),
      isCorrect,
      marksAwarded,
      correctAnswer,
      explanation: q.explanation,
      thetaAfter: nextExamTheta,
      masteryAfter,
      scheduledRevision,
    };
  });
}

export function getConceptMasteryMap(userId: number): Map<number, number> {
  const db = getDb();
  const rows = db
    .prepare("SELECT concept_id, mastery_score FROM concept_mastery WHERE user_id = ?")
    .all(userId) as Array<{ concept_id: number; mastery_score: number }>;
  const map = new Map<number, number>();
  for (const r of rows) map.set(r.concept_id, r.mastery_score);
  return map;
}
