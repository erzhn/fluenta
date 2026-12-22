import { localDate, localDateOffset } from './date'

/** Через сколько дней повторять карточку из каждого ящика. */
export const LEITNER_INTERVALS = [0, 1, 3, 7, 14, 30] as const
export const LAST_BOX = LEITNER_INTERVALS.length - 1

export interface CardState {
  box: number
  /** Локальная дата YYYY-MM-DD */
  nextReview: string
}
export type SRSState = Record<string, CardState>

export function grade(card: CardState | undefined, correct: boolean, now: Date = new Date()): CardState {
  const box = correct ? Math.min((card?.box ?? 0) + 1, LAST_BOX) : 0
  return { box, nextReview: localDateOffset(LEITNER_INTERVALS[box], now) }
}

export function boxFromInterval(interval: number, repetitions: number): number {
  const exact = (LEITNER_INTERVALS as readonly number[]).indexOf(interval)
  // Интервал 1 бывает и у только что добавленных слов, у которых ещё нет повторений.
  if (exact >= 0) return repetitions === 0 ? 0 : exact
  return Math.min(Math.max(repetitions, 0), LAST_BOX)
}

/** Сначала слова, которым подошёл срок (самые старые вперёд), затем новые. */
export function studyQueue<T extends { id: string }>(words: T[], srs: SRSState, limit: number, now: Date = new Date()): T[] {
  const today = localDate(now)
  const due = words
    .filter((w) => srs[w.id] && srs[w.id].nextReview <= today)
    .sort((a, b) => srs[a.id].nextReview.localeCompare(srs[b.id].nextReview))
  const fresh = words.filter((w) => !srs[w.id])
  return [...due, ...fresh].slice(0, limit)
}
