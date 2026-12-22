import { describe, expect, it } from 'vitest'
import { boxFromInterval, grade, LAST_BOX, studyQueue } from '@/lib/leitner'

const today = new Date(2026, 11, 20, 12)

describe('grade', () => {
  it('верный ответ двигает слово в следующий ящик', () => {
    expect(grade(undefined, true, today)).toEqual({ box: 1, nextReview: '2026-12-21' })
    expect(grade({ box: 2, nextReview: '2026-12-20' }, true, today)).toEqual({ box: 3, nextReview: '2026-12-27' })
  })
  it('последний ящик не превышается', () => {
    expect(grade({ box: LAST_BOX, nextReview: '2026-12-20' }, true, today)).toEqual({ box: LAST_BOX, nextReview: '2027-01-19' })
  })
  it('ошибка возвращает слово в начало', () => {
    expect(grade({ box: 4, nextReview: '2026-12-20' }, false, today)).toEqual({ box: 0, nextReview: '2026-12-20' })
  })
})

describe('studyQueue', () => {
  const words = ['new', 'late', 'soon', 'due'].map((id) => ({ id }))
  const srs = {
    late: { box: 1, nextReview: '2026-12-01' },
    soon: { box: 1, nextReview: '2026-12-21' },
    due: { box: 5, nextReview: '2026-12-20' },
  }
  it('сначала просроченные, затем новые, рано повторять не предлагает', () => {
    expect(studyQueue(words, srs, 10, today).map((w) => w.id)).toEqual(['late', 'due', 'new'])
  })
  it('соблюдает размер сессии', () => {
    expect(studyQueue(words, srs, 1, today)).toHaveLength(1)
  })
})

it('boxFromInterval отличает новое слово от повторённого вчера', () => {
  expect(boxFromInterval(1, 0)).toBe(0)
  expect(boxFromInterval(1, 1)).toBe(1)
  expect(boxFromInterval(30, 5)).toBe(5)
  expect(boxFromInterval(400, 9)).toBe(LAST_BOX)
})
