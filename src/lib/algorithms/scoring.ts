import { safeJsonParse } from "../format";

export type QuestionType = "mcq" | "msq" | "numerical";
export type SelectedAnswer = number | number[] | string | null;

export interface GradableQuestion {
  question_type: QuestionType;
  correct_answer_json: string;
  marks: number;
  negative_marks: number;
}

export function normalizeMsqIndices(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<number>();
  for (const v of value) {
    const n = Number(v);
    if (Number.isInteger(n) && n >= 0) unique.add(n);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function isAnswerAttempted(questionType: QuestionType, selectedAnswer: unknown): boolean {
  if (selectedAnswer === null || selectedAnswer === undefined) return false;
  if (questionType === "msq") {
    return normalizeMsqIndices(selectedAnswer).length > 0;
  }
  if (typeof selectedAnswer === "string") {
    return selectedAnswer.trim().length > 0;
  }
  return true;
}

export function validateMcqAnswer(expected: unknown, selectedAnswer: unknown): boolean {
  if (selectedAnswer === null || selectedAnswer === undefined || selectedAnswer === "" || Array.isArray(selectedAnswer)) {
    return false;
  }
  const s = Number(selectedAnswer);
  const e = Number(expected);
  if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e < 0) {
    return false;
  }
  return s === e;
}

export function validateMsqAnswer(expected: unknown, selectedAnswer: unknown): boolean {
  const expectedSet = normalizeMsqIndices(expected);
  const selectedSet = normalizeMsqIndices(selectedAnswer);
  if (expectedSet.length === 0 || selectedSet.length === 0) {
    return false;
  }
  // Exact full-set match: partial credit is NOT awarded, and extra selections fail
  if (expectedSet.length !== selectedSet.length) {
    return false;
  }
  for (let i = 0; i < expectedSet.length; i++) {
    if (expectedSet[i] !== selectedSet[i]) return false;
  }
  return true;
}

export function validateNumericalAnswer(expected: unknown, selectedAnswer: unknown): boolean {
  if (selectedAnswer === null || selectedAnswer === undefined || Array.isArray(selectedAnswer)) {
    return false;
  }
  const selectedStr = String(selectedAnswer).trim();
  const expectedStr = String(expected ?? "").trim();
  if (!selectedStr || !expectedStr) return false;

  const s = Number(selectedStr);
  const e = Number(expectedStr);
  if (!Number.isNaN(e) && Number.isFinite(e)) {
    if (Number.isNaN(s) || !Number.isFinite(s)) return false;
    return Math.abs(s - e) <= 0.01 * Math.max(1, Math.abs(e));
  }
  return selectedStr.toLowerCase() === expectedStr.toLowerCase();
}

export function checkAnswerCorrect(
  questionType: QuestionType,
  correctAnswerJson: string,
  selectedAnswer: unknown
): boolean {
  if (!isAnswerAttempted(questionType, selectedAnswer)) {
    return false;
  }
  const expected = safeJsonParse<unknown>(correctAnswerJson, null);
  if (questionType === "mcq") {
    return validateMcqAnswer(expected, selectedAnswer);
  }
  if (questionType === "msq") {
    return validateMsqAnswer(expected, selectedAnswer);
  }
  return validateNumericalAnswer(expected, selectedAnswer);
}

export function scoreItem(
  q: GradableQuestion,
  selectedAnswer: unknown,
  positiveOverride?: number,
  negativeOverride?: number
): { attempted: boolean; isCorrect: boolean | null; marksAwarded: number } {
  if (!isAnswerAttempted(q.question_type, selectedAnswer)) {
    return { attempted: false, isCorrect: null, marksAwarded: 0 };
  }
  const pos = positiveOverride ?? q.marks;
  const neg = negativeOverride ?? q.negative_marks;
  const isCorrect = checkAnswerCorrect(q.question_type, q.correct_answer_json, selectedAnswer);
  const rawMarks = isCorrect ? pos : -neg;
  // Avoid -0 in JS
  return {
    attempted: true,
    isCorrect,
    marksAwarded: Object.is(rawMarks, -0) ? 0 : Number(rawMarks.toFixed(2)),
  };
}
