import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeSm2, estimateRetention } from "../src/lib/algorithms/sm2";
import { fisherInformation, rankAdaptiveCandidates, raschProbability, updateMastery, updateTheta } from "../src/lib/algorithms/irt";
import { computeTopologicalLayers, findWeakPrerequisites, wouldCreateCycle } from "../src/lib/algorithms/dag";
import { checkAnswerCorrect, scoreItem, validateMcqAnswer, validateMsqAnswer, validateNumericalAnswer } from "../src/lib/algorithms/scoring";
import { hashPassword, verifyPassword } from "../src/lib/auth";
import { sanitizeFtsQuery } from "../src/lib/format";

describe("Auth crypto", () => {
  it("hashes passwords with scrypt and unique salts", () => {
    const h1 = hashPassword("StrongPass!123");
    const h2 = hashPassword("StrongPass!123");
    assert.ok(h1.startsWith("scrypt$"));
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword("StrongPass!123", h1), true);
    assert.equal(verifyPassword("WrongPassword", h1), false);
    assert.equal(verifyPassword("StrongPass!123", "invalid"), false);
  });
});

describe("SM-2 Spaced Repetition", () => {
  it("progresses interval 1 -> 6 -> EF*6 on good reviews", () => {
    const base = new Date("2026-01-01T00:00:00Z");
    const s1 = computeSm2({ easeFactor: 2.5, intervalDays: 1, repetitions: 0, lapses: 0 }, 4, base);
    assert.equal(s1.intervalDays, 1);
    assert.equal(s1.repetitions, 1);

    const s2 = computeSm2(s1, 4, base);
    assert.equal(s2.intervalDays, 6);
    assert.equal(s2.repetitions, 2);

    const s3 = computeSm2(s2, 5, base);
    assert.ok(s3.intervalDays >= 15);
    assert.equal(s3.repetitions, 3);
  });

  it("resets repetitions and increments lapses on recall failure", () => {
    const r = computeSm2({ easeFactor: 2.5, intervalDays: 12, repetitions: 3, lapses: 0 }, 1);
    assert.equal(r.repetitions, 0);
    assert.equal(r.intervalDays, 1);
    assert.equal(r.lapses, 1);
    assert.ok(r.easeFactor >= 1.3);
  });

  it("computes decaying forgetting-curve retention", () => {
    assert.equal(estimateRetention(0, 6, 2.5), 1);
    assert.ok(estimateRetention(3, 6, 2.5) > estimateRetention(10, 6, 2.5));
    assert.ok(estimateRetention(10, 6, 2.5) > 0);
  });
});

describe("1PL Rasch IRT Adaptive Engine", () => {
  it("peaks Fisher information when theta equals difficulty b", () => {
    assert.equal(Number(raschProbability(0, 0).toFixed(2)), 0.5);
    assert.equal(Number(fisherInformation(0.5, 0.5).toFixed(2)), 0.25);
    assert.ok(fisherInformation(0.5, 0.5) > fisherInformation(0.5, 2.5));
  });

  it("updates theta upward on correct and downward on wrong", () => {
    const up = updateTheta(0, 0, true, 0);
    const down = updateTheta(0, 0, false, 0);
    assert.ok(up > 0);
    assert.ok(down < 0);
  });

  it("respects prerequisite readiness when ranking adaptive candidates", () => {
    const ranked = rankAdaptiveCandidates(
      0,
      [
        { id: 1, concept_id: 1, difficulty_b: 0, weightage_hint: 1, prereqs_ready: false, recent_attempts: 0, last_was_correct: null },
        { id: 2, concept_id: 2, difficulty_b: 0.1, weightage_hint: 1, prereqs_ready: true, recent_attempts: 0, last_was_correct: null },
      ],
      true
    );
    assert.equal(ranked[0].id, 2);
  });

  it("updates concept mastery smoothly within [0, 1]", () => {
    const m1 = updateMastery(0.4, 0, true, 3);
    assert.ok(m1 > 0.7 && m1 <= 1);
    const m2 = updateMastery(m1, 1, false, 3);
    assert.ok(m2 < m1 && m2 >= 0);
  });
});

describe("Concept Dependency DAG", () => {
  const edges = [
    { id: 1, prerequisite_id: 1, concept_id: 2, weight: 1 },
    { id: 2, prerequisite_id: 2, concept_id: 3, weight: 1 },
  ];

  it("detects cycles accurately before edge insertion", () => {
    assert.equal(wouldCreateCycle(edges, 3, 1), true);
    assert.equal(wouldCreateCycle(edges, 2, 2), true);
    assert.equal(wouldCreateCycle(edges, 1, 3), false);
  });

  it("computes Kahn topological layers", () => {
    const res = computeTopologicalLayers([1, 2, 3], edges);
    assert.equal(res.hasCycle, false);
    assert.deepEqual(res.order, [1, 2, 3]);
    assert.equal(res.depthById.get(1), 0);
    assert.equal(res.depthById.get(2), 1);
    assert.equal(res.depthById.get(3), 2);
  });

  it("finds weak prerequisite root causes", () => {
    const nodes = new Map([
      [1, { id: 1, name: "Limits", mastery: 0.3 }],
      [2, { id: 2, name: "Derivatives", mastery: 0.85 }],
      [3, { id: 3, name: "Integration", mastery: 0.2 }],
    ]);
    const weak = findWeakPrerequisites(3, nodes, edges, 0.6);
    assert.equal(weak.length, 1);
    assert.equal(weak[0].name, "Limits");
    assert.equal(weak[0].distance, 2);
  });
});

describe("Mock Test Scoring & FTS Sanitizer", () => {
  it("grades MCQ, MSQ, numerical, and skipped items accurately", () => {
    // MCQ
    assert.equal(validateMcqAnswer(2, 2), true);
    assert.equal(validateMcqAnswer(2, 1), false);
    assert.equal(validateMcqAnswer(2, [2]), false);
    assert.equal(checkAnswerCorrect("mcq", "2", 2), true);
    assert.equal(checkAnswerCorrect("mcq", "2", 1), false);

    // MSQ — exact full-set match required, order-independent, duplicates ignored
    assert.equal(validateMsqAnswer([0, 2], [0, 2]), true);
    assert.equal(validateMsqAnswer([0, 2], [2, 0]), true);
    assert.equal(validateMsqAnswer([0, 2], [2, 0, 2]), true);
    assert.equal(validateMsqAnswer([0, 2], [0]), false, "Partial MSQ must be marked wrong");
    assert.equal(validateMsqAnswer([0, 2], [0, 1, 2]), false, "Extra MSQ option must be marked wrong");
    assert.equal(validateMsqAnswer([0, 2], []), false);
    assert.equal(checkAnswerCorrect("msq", "[1, 3]", [3, 1]), true);
    assert.equal(checkAnswerCorrect("msq", "[1, 3]", [1]), false);

    // Numerical (NAT) — 1% tolerance, rejects blank / NaN / array
    assert.equal(validateNumericalAnswer(3.14, 3.141), true);
    assert.equal(validateNumericalAnswer(100, 100.9), true);
    assert.equal(validateNumericalAnswer(100, 105), false);
    assert.equal(validateNumericalAnswer(42, "not-a-number"), false);
    assert.equal(validateNumericalAnswer(42, [42]), false);
    assert.equal(checkAnswerCorrect("numerical", "3.14", 3.141), true);

    // Negative marking & skipped handling
    const mcqRight = scoreItem({ question_type: "mcq", correct_answer_json: "1", marks: 4, negative_marks: 1 }, 1);
    assert.deepEqual(mcqRight, { attempted: true, isCorrect: true, marksAwarded: 4 });

    const mcqWrong = scoreItem({ question_type: "mcq", correct_answer_json: "1", marks: 4, negative_marks: 1 }, 0);
    assert.deepEqual(mcqWrong, { attempted: true, isCorrect: false, marksAwarded: -1 });

    const mcqSkip = scoreItem({ question_type: "mcq", correct_answer_json: "1", marks: 4, negative_marks: 1 }, null);
    assert.deepEqual(mcqSkip, { attempted: false, isCorrect: null, marksAwarded: 0 });

    // MSQ with 0 negative marking (GATE standard)
    const msqZeroNegWrong = scoreItem({ question_type: "msq", correct_answer_json: "[0,2]", marks: 2, negative_marks: 0 }, [0]);
    assert.deepEqual(msqZeroNegWrong, { attempted: true, isCorrect: false, marksAwarded: 0 });

    // MSQ with explicit negative marking
    const msqNegWrong = scoreItem({ question_type: "msq", correct_answer_json: "[0,2]", marks: 4, negative_marks: 1 }, [0, 1, 2]);
    assert.deepEqual(msqNegWrong, { attempted: true, isCorrect: false, marksAwarded: -1 });

    const msqRight = scoreItem({ question_type: "msq", correct_answer_json: "[0,2]", marks: 2, negative_marks: 0 }, [2, 0]);
    assert.deepEqual(msqRight, { attempted: true, isCorrect: true, marksAwarded: 2 });

    const msqEmptySkip = scoreItem({ question_type: "msq", correct_answer_json: "[0,2]", marks: 2, negative_marks: 0 }, []);
    assert.deepEqual(msqEmptySkip, { attempted: false, isCorrect: null, marksAwarded: 0 });

    // Numerical scoring (wrong with 0 neg vs explicit neg)
    const numWrongZeroNeg = scoreItem({ question_type: "numerical", correct_answer_json: "42", marks: 2, negative_marks: 0 }, "99");
    assert.deepEqual(numWrongZeroNeg, { attempted: true, isCorrect: false, marksAwarded: 0 });

    const numWrongNeg = scoreItem({ question_type: "numerical", correct_answer_json: "42", marks: 4, negative_marks: 1 }, "99");
    assert.deepEqual(numWrongNeg, { attempted: true, isCorrect: false, marksAwarded: -1 });
  });

  it("sanitizes FTS5 queries safely", () => {
    assert.equal(sanitizeFtsQuery("newton's law!"), '"newtons"* AND "law"*');
    assert.equal(sanitizeFtsQuery("   "), "");
  });
});
