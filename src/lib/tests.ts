import { getDb, withTransaction } from "@/lib/db";
import { scoreItem, type QuestionType } from "@/lib/algorithms/scoring";
import { safeJsonParse } from "@/lib/format";
import { updateItemDifficulty, updateMastery, updateTheta } from "@/lib/algorithms/irt";

export function finalizeTestSession(testId: number, userId: number, forcedStatus: "submitted" | "expired" = "submitted") {
  return withTransaction((db) => {
    const session = db
      .prepare("SELECT * FROM test_sessions WHERE id = ? AND user_id = ?")
      .get(testId, userId) as
      | {
          id: number;
          user_id: number;
          exam_id: number;
          status: string;
          positive_marks: number;
          negative_marks: number;
        }
      | undefined;

    if (!session) throw new Error("TEST_NOT_FOUND");
    if (session.status !== "in_progress") return session;

    const items = db
      .prepare(
        `SELECT ti.*, q.subject_id, q.topic_id, q.concept_id, q.question_type, q.difficulty_b,
                q.marks, q.negative_marks, q.correct_answer_json
         FROM test_items ti
         JOIN questions q ON q.id = ti.question_id
         WHERE ti.test_session_id = ?
         ORDER BY ti.position ASC`
      )
      .all(testId) as Array<{
      id: number;
      question_id: number;
      selected_answer_json: string | null;
      time_spent_seconds: number;
      subject_id: number;
      topic_id: number;
      concept_id: number;
      question_type: QuestionType;
      difficulty_b: number;
      marks: number;
      negative_marks: number;
      correct_answer_json: string;
    }>;

    let totalScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;

    for (const item of items) {
      const selected = item.selected_answer_json ? safeJsonParse<number | number[] | string | null>(item.selected_answer_json, null) : null;
      // Preserve zero negative marking on MSQ / NAT questions even inside mixed mock tests
      const effectiveNeg = item.question_type === "mcq" ? session.negative_marks : item.negative_marks;
      const graded = scoreItem(item, selected, session.positive_marks, effectiveNeg);

      db.prepare("UPDATE test_items SET is_correct = ?, marks_awarded = ?, updated_at = datetime('now') WHERE id = ?").run(
        graded.isCorrect === null ? null : graded.isCorrect ? 1 : 0,
        graded.marksAwarded,
        item.id
      );

      if (!graded.attempted) {
        unattemptedCount++;
        continue;
      }

      totalScore += graded.marksAwarded;
      const isCorrect = Boolean(graded.isCorrect);
      if (isCorrect) correctCount++;
      else wrongCount++;

      // Update ability (exam, overall, subject)
      const getAb = (st: string, sid: number) =>
        (db.prepare("SELECT theta, samples FROM student_ability WHERE user_id = ? AND scope_type = ? AND scope_id = ?").get(userId, st, sid) as
          | { theta: number; samples: number }
          | undefined) ?? { theta: 0, samples: 0 };
      const setAb = (st: string, sid: number, theta: number, samples: number) =>
        db
          .prepare(
            `INSERT INTO student_ability (user_id, scope_type, scope_id, theta, samples, updated_at)
             VALUES (?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(user_id, scope_type, scope_id) DO UPDATE SET theta = excluded.theta, samples = excluded.samples, updated_at = datetime('now')`
          )
          .run(userId, st, sid, theta, samples);

      const ov = getAb("overall", 0);
      setAb("overall", 0, updateTheta(ov.theta, item.difficulty_b, isCorrect, ov.samples), ov.samples + 1);
      const ex = getAb("exam", session.exam_id);
      const nextExamTheta = updateTheta(ex.theta, item.difficulty_b, isCorrect, ex.samples);
      setAb("exam", session.exam_id, nextExamTheta, ex.samples + 1);
      const sj = getAb("subject", item.subject_id);
      setAb("subject", item.subject_id, updateTheta(sj.theta, item.difficulty_b, isCorrect, sj.samples), sj.samples + 1);

      db.prepare("UPDATE questions SET difficulty_b = ? WHERE id = ?").run(updateItemDifficulty(item.difficulty_b, sj.theta, isCorrect), item.question_id);

      // Update concept mastery
      const pm = db
        .prepare("SELECT mastery_score, attempts_count, correct_count, avg_time_seconds FROM concept_mastery WHERE user_id = ? AND concept_id = ?")
        .get(userId, item.concept_id) as
        | { mastery_score: number; attempts_count: number; correct_count: number; avg_time_seconds: number }
        | undefined;
      const pc = pm?.attempts_count ?? 0;
      const nextM = updateMastery(pm?.mastery_score ?? 0.4, pc, isCorrect, 2);
      const nc = pc + 1;
      const avgT = Number((((pm?.avg_time_seconds ?? 0) * pc + item.time_spent_seconds) / nc).toFixed(2));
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
      ).run(userId, item.concept_id, nextM, nc, (pm?.correct_count ?? 0) + (isCorrect ? 1 : 0), avgT);

      // Log question attempt
      db.prepare(
        `INSERT INTO question_attempts (
           user_id, question_id, mode, test_session_id, selected_answer_json,
           is_correct, marks_awarded, time_spent_seconds, confidence, error_category, theta_after
         ) VALUES (?, ?, 'mock', ?, ?, ?, ?, ?, 2, ?, ?)`
      ).run(
        userId,
        item.question_id,
        testId,
        JSON.stringify(selected),
        isCorrect ? 1 : 0,
        graded.marksAwarded,
        item.time_spent_seconds,
        isCorrect ? "none" : "concept_gap",
        nextExamTheta
      );

      // Auto-schedule wrong answers to Smart Revision
      if (!isCorrect) {
        const rev = db
          .prepare("SELECT id FROM revision_cards WHERE user_id = ? AND card_type = 'question' AND question_id = ?")
          .get(userId, item.question_id) as { id: number } | undefined;
        if (!rev) {
          db.prepare("INSERT INTO revision_cards (user_id, card_type, question_id, due_at) VALUES (?, 'question', ?, datetime('now'))").run(userId, item.question_id);
        } else {
          db.prepare("UPDATE revision_cards SET due_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(rev.id);
        }
      }
    }

    const attempted = correctCount + wrongCount;
    const accuracy = attempted > 0 ? Number((correctCount / attempted).toFixed(4)) : 0;
    const maxScore = items.length * session.positive_marks;

    db.prepare(
      `UPDATE test_sessions
       SET status = ?, submitted_at = datetime('now'), score = ?, max_score = ?, accuracy = ?,
           correct_count = ?, wrong_count = ?, unattempted_count = ?
       WHERE id = ?`
    ).run(forcedStatus, Number(totalScore.toFixed(2)), maxScore, accuracy, correctCount, wrongCount, unattemptedCount, testId);

    const totalTime = items.reduce((acc, i) => acc + i.time_spent_seconds, 0);
    db.prepare("INSERT INTO study_events (user_id, event_type, duration_seconds, meta_json) VALUES (?, 'mock_test', ?, ?)").run(
      userId,
      totalTime,
      JSON.stringify({ testId, score: totalScore, maxScore })
    );

    return db.prepare("SELECT * FROM test_sessions WHERE id = ?").get(testId);
  });
}
