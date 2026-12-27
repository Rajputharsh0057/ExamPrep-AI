export interface Sm2State {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
}

export interface Sm2Result extends Sm2State {
  quality: number;
  nextDueIso: string;
}

/**
 * SuperMemo-2 (SM-2) spaced repetition update.
 * Quality scale: 0 = blackout, 1 = again, 2 = wrong/familiar, 3 = hard, 4 = good, 5 = easy.
 */
export function computeSm2(prev: Sm2State, quality: number, now: Date = new Date()): Sm2Result {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { easeFactor, intervalDays, repetitions, lapses } = prev;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  }

  // Standard SM-2 ease-factor update with floor 1.3
  const efDelta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  easeFactor = Number(Math.max(1.3, easeFactor + efDelta).toFixed(4));

  const nextDue = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  const nextDueIso = nextDue.toISOString().replace("T", " ").slice(0, 19);

  return {
    quality: q,
    easeFactor,
    intervalDays,
    repetitions,
    lapses,
    nextDueIso,
  };
}

/**
 * Exponential forgetting curve retention probability R(t) = exp(-t / S).
 */
export function estimateRetention(elapsedDays: number, intervalDays: number, easeFactor: number): number {
  if (elapsedDays <= 0) return 1.0;
  const stability = Math.max(1, intervalDays * (easeFactor / 2.5));
  return Math.max(0, Math.min(1, Math.exp(-elapsedDays / stability)));
}
