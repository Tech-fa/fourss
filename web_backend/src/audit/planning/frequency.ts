/** Map total planning score to suggested audit interval in months (D5). */
export function suggestedIntervalMonths(totalScore: number): number {
  if (totalScore >= 5) {
    return 6;
  }
  if (totalScore >= 3) {
    return 12;
  }
  if (totalScore >= 1) {
    return 24;
  }
  return 36;
}

export function totalScoreFromSignals(
  signals: { points: number }[],
): number {
  return signals.reduce((sum, signal) => sum + signal.points, 0);
}