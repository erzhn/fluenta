import { describe, expect, it } from 'vitest'
import { nextSchedule, reviewUpdate } from '@/lib/srs'

const fresh = { interval: 1, ease_factor: 2.5, repetitions: 0 }

describe('nextSchedule', () => {
  it('растягивает интервал 1 → 6 → 15 при ответах «Хорошо»', () => {
    const first = nextSchedule(fresh, 3)
    const second = nextSchedule(first, 3)
    const third = nextSchedule(second, 3)
    expect([first.interval, second.interval, third.interval]).toEqual([1, 6, 15])
    expect(third.repetitions).toBe(3)
  })

  it('«Забыл» сбрасывает карточку', () => {
    expect(nextSchedule({ interval: 40, ease_factor: 2.5, repetitions: 6 }, 1)).toEqual({ interval: 1, ease_factor: 2.3, repetitions: 0 })
  })

  it('держит лёгкость в пределах 1.3–3.0', () => {
    expect(nextSchedule({ ...fresh, ease_factor: 1.35 }, 1).ease_factor).toBe(1.3)
    expect(nextSchedule({ ...fresh, ease_factor: 2.95 }, 4).ease_factor).toBe(3)
  })
})

describe('reviewUpdate', () => {
  it('назначает повторение на начало дня, чтобы слово было доступно с утра', () => {
    const now = new Date(2026, 0, 31, 23, 30)
    const update = reviewUpdate(fresh, 3, now)
    expect(new Date(update.next_review)).toEqual(new Date(2026, 1, 1))
    expect(update.last_reviewed).toBe(now.toISOString())
  })
})
