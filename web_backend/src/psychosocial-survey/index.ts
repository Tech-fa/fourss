export type ScoredAnswer = { value: number; reverse: boolean };

/**
 * Dimension index 0–100 (100 = most adverse). D1: reverse values count as 6 - v;
 * index = (mean - 1) / 4 * 100, rounded to 1 decimal.
 */
export function computeDimensionIndex(answers: ScoredAnswer[]): number {
  if (!answers.length) {
    return 0;
  }
  const scored = answers.map((a) => (a.reverse ? 6 - a.value : a.value));
  const mean = scored.reduce((s, v) => s + v, 0) / scored.length;
  const index = ((mean - 1) / 4) * 100;
  return Math.round(index * 10) / 10;
}