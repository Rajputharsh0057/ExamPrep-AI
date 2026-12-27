import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeSm2, estimateRetention } from "../src/lib/algorithms/sm2";
import { fisherInformation, rankAdaptiveCandidates, raschProbability, updateMastery, updateTheta } from "../src/lib/algorithms/irt";
import { computeTopologicalLayers, findWeakPrerequisites, wouldCreateCycle } from "../src/lib/algorithms/dag";
import { checkAnswerCorrect, scoreItem } from "../src/lib/algorithms/scoring";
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
  it("grades MCQ, numerical, and skipped items accurately", () => {
    assert.equal(checkAnswerCorrect("mcq", "2", 2), true);
    assert.equal(checkAnswerCorrect("mcq", "2", 1), false);
    assert.equal(checkAnswerCorrect("numerical", "3.14", 3.141), true);

    const right = scoreItem({ question_type: "mcq", correct_answer_json: "1", marks: 4, negative_marks: 1 }, 1);
    assert.deepEqual(right, { attempted: true, isCorrect: true, marksAwarded: 4 });

    const wrong = scoreItem({ question_type: "mcq", correct_answer_json: "1", marks: 4, negative_marks: 1 }, 0);
    assert.deepEqual(wrong, { attempted: true, isCorrect: false, marksAwarded: -1 });

    const skip = scoreItem({ question_type: "mcq", correct_answer_json: "1", marks: 4, negative_marks: 1 }, null);
    assert.deepEqual(skip, { attempted: false, isCorrect: null, marksAwarded: 0 });
  });

  it("sanitizes FTS5 queries safely", () => {
    assert.equal(sanitizeFtsQuery("newton's law!"), '"newtons"* AND "law"*');
    assert.equal(sanitizeFtsQuery("   "), "");
  });
});
