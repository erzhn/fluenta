/** Класс цвета для результата: хорошо, средне или плохо. */
export function scoreTone(score: number, good: number, fair: number): string {
  return score >= good ? 'text-success' : score >= fair ? 'text-warning' : 'text-destructive'
}
