import type { VocabWord } from '@/types'

export type Rating = 1 | 2 | 3 | 4 // 1=Забыл 2=Сложно 3=Хорошо 4=Легко

const MIN_EASE = 1.3
const MAX_EASE = 3.0

type SRSFields = Pick<VocabWord, 'interval' | 'ease_factor' | 'repetitions'>

/** SM-2: новые параметры карточки после оценки. */
export function nextSchedule(card: SRSFields, rating: Rating): SRSFields {
  const { ease_factor: ease, repetitions } = card
  if (rating === 1) return { interval: 1, ease_factor: Math.max(MIN_EASE, ease - 0.2), repetitions: 0 }

  const base = repetitions === 0 ? 1 : repetitions === 1 ? 6 : card.interval
  if (rating === 2) {
    return { interval: base, ease_factor: Math.max(MIN_EASE, ease - 0.15), repetitions: Math.max(1, repetitions) }
  }
  const factor = rating === 4 ? ease * 1.3 : ease
  return {
    interval: repetitions < 2 ? base : Math.max(1, Math.round(card.interval * factor)),
    ease_factor: rating === 4 ? Math.min(MAX_EASE, ease + 0.1) : ease,
    repetitions: repetitions + 1,
  }
}

export function reviewUpdate(card: SRSFields, rating: Rating, now: Date = new Date()) {
  const next = nextSchedule(card, rating)
  const due = new Date(now)
  due.setHours(0, 0, 0, 0)
  due.setDate(due.getDate() + next.interval)
  return {
    ...next,
    next_review: due.toISOString(),
    last_reviewed: now.toISOString(),
    difficulty: 5 - rating + 1,
  }
}
