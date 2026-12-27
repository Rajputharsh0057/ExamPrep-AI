import { safeJsonParse } from "../format";

export interface GradableQuestion {
  question_type: "mcq" | "numerical";
  correct_answer_json: string;
  marks: number;
  negative_marks: number;
}

export function checkAnswerCorrect(
  questionType: "mcq" | "numerical",
  correctAnswerJson: string,
  selectedAnswer: unknown
): boolean {
  if (selectedAnswer === null || selectedAnswer === undefined || selectedAnswer === "") {
    return false;
  }
  const expected = safeJsonParse<number | string>(correctAnswerJson, "");
  if (questionType === "mcq") {
    return Number(selectedAnswer) === Number(expected);
  }
  const s = Number(selectedAnswer);
  const e = Number(expected);
  if (Number.isNaN(s) || Number.isNaN(e)) {
    return String(selectedAnswer).trim().toLowerCase() === String(expected).trim().toLowerCase();
  }
  return Math.abs(s - e) <= 0.01 * Math.max(1, Math.abs(e));
}

export function scoreItem(
  q: GradableQuestion,
  selectedAnswer: unknown,
  positiveOverride?: number,
  negativeOverride?: number
): { attempted: boolean; isCorrect: boolean | null; marksAwarded: number } {
  if (selectedAnswer === null || selectedAnswer === undefined || selectedAnswer === "") {
    return { attempted: false, isCorrect: null, marksAwarded: 0 };
  }
  const pos = positiveOverride ?? q.marks;
  const neg = negativeOverride ?? q.negative_marks;
  const isCorrect = checkAnswerCorrect(q.question_type, q.correct_answer_json, selectedAnswer);
  return {
    attempted: true,
    isCorrect,
    marksAwarded: isCorrect ? pos : -neg,
  };
}
