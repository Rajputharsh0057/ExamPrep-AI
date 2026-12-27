export const THETA_MIN = -3.0;
export const THETA_MAX = 3.0;

/**
 * 1PL Rasch / Logistic Item Response Theory probability of a correct answer.
 */
export function raschProbability(theta: number, difficultyB: number): number {
  const diff = Math.max(-10, Math.min(10, theta - difficultyB));
  return 1 / (1 + Math.exp(-diff));
}

/**
 * Fisher information at ability theta for a 1PL item with difficulty b.
 * Peaks at 0.25 when theta === b (maximum diagnostic value).
 */
export function fisherInformation(theta: number, difficultyB: number): number {
  const p = raschProbability(theta, difficultyB);
  return p * (1 - p);
}

/**
 * Decaying step update for student ability estimate theta.
 */
export function updateTheta(theta: number, difficultyB: number, isCorrect: boolean, sampleCount: number): number {
  const p = raschProbability(theta, difficultyB);
  const y = isCorrect ? 1 : 0;
  const step = Math.max(0.12, 0.45 / (1 + 0.08 * Math.max(0, sampleCount)));
  const next = theta + step * (y - p);
  return Number(Math.max(THETA_MIN, Math.min(THETA_MAX, next)).toFixed(4));
}

/**
 * Gently calibrates item difficulty b from real student attempts.
 */
export function updateItemDifficulty(difficultyB: number, theta: number, isCorrect: boolean): number {
  const p = raschProbability(theta, difficultyB);
  const y = isCorrect ? 1 : 0;
  const next = difficultyB - 0.05 * (y - p);
  return Number(Math.max(THETA_MIN, Math.min(THETA_MAX, next)).toFixed(4));
}

/**
 * Exponentially smoothed mastery update with time/confidence awareness.
 */
export function updateMastery(
  currentMastery: number,
  attemptsCount: number,
  isCorrect: boolean,
  confidence: number
): number {
  // Reward confident correct slightly more, penalize confident wrong slightly more
  const signal = isCorrect
    ? confidence === 3
      ? 1.0
      : confidence === 1
        ? 0.7
        : 0.88
    : confidence === 3
      ? 0.0
      : 0.1;

  if (attemptsCount <= 0) {
    return Number((0.5 * 0.4 + signal * 0.6).toFixed(4));
  }
  const alpha = Math.max(0.22, 0.55 / (1 + 0.15 * attemptsCount));
  const next = currentMastery * (1 - alpha) + signal * alpha;
  return Number(Math.max(0, Math.min(1, next)).toFixed(4));
}

export interface AdaptiveCandidate {
  id: number;
  concept_id: number;
  difficulty_b: number;
  weightage_hint: number;
  prereqs_ready: boolean;
  recent_attempts: number;
  last_was_correct: boolean | null;
}

export interface RankedCandidate {
  id: number;
  score: number;
  probability: number;
  information: number;
  reasons: string[];
}

export function rankAdaptiveCandidates(
  theta: number,
  candidates: AdaptiveCandidate[],
  respectPrereqs: boolean
): RankedCandidate[] {
  return candidates
    .map((c) => {
      const probability = raschProbability(theta, c.difficulty_b);
      const information = fisherInformation(theta, c.difficulty_b); // max 0.25
      let score = information * 4.0; // scale [0..1]
      const reasons: string[] = [];

      if (information >= 0.21) {
        reasons.push("Optimal challenge zone (≈50–70% success probability)");
      } else if (c.difficulty_b > theta) {
        reasons.push("Stretch item above current ability");
      } else {
        reasons.push("Consolidation item to reinforce fundamentals");
      }

      const weightBonus = Math.min(0.3, (c.weightage_hint - 0.8) * 0.25);
      if (weightBonus > 0.05) {
        score += weightBonus;
        reasons.push("High-weightage Exam DNA topic");
      }

      if (respectPrereqs) {
        if (c.prereqs_ready) {
          score += 0.25;
          reasons.push("Prerequisites satisfied");
        } else {
          score -= 0.55;
          reasons.push("Prerequisite concept below mastery threshold");
        }
      }

      if (c.recent_attempts === 0) {
        score += 0.35;
        reasons.push("Unseen question");
      } else if (c.last_was_correct === false) {
        score += 0.2;
        reasons.push("Previously missed — targeted recovery");
      } else {
        score -= Math.min(0.6, 0.25 * c.recent_attempts);
      }

      return {
        id: c.id,
        score: Number(score.toFixed(4)),
        probability: Number(probability.toFixed(3)),
        information: Number(information.toFixed(3)),
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}
