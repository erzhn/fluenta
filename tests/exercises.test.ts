import { describe, expect, it } from 'vitest'
import { sameAnswer } from '@/lib/answers'
import { LESSONS } from '@/lib/lessons-data'
import { ALL_MODULE_LESSONS } from '@/lib/modules-data'

describe('sameAnswer', () => {
  it('прощает регистр, апостроф, пробелы и точку', () => {
    expect(sameAnswer(' Don’t  go. ', "don't go")).toBe(true)
  })
  it('не прощает ошибку', () => {
    expect(sameAnswer('go', 'goes')).toBe(false)
    expect(sameAnswer('', 'goes')).toBe(false)
  })
})

describe('на каждое задание можно ответить верно', () => {
  const lessons = [...LESSONS, ...ALL_MODULE_LESSONS]
  const exercises = lessons.flatMap((l) => l.exercises.map((e) => ({ ...e, id: l.id })))

  it('верный ответ есть среди вариантов', () => {
    const quiz = lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, id: l.id })))
    const choices = [...exercises.filter((e) => e.type === 'multiple_choice'), ...quiz]
    expect(choices.filter((q) => !q.options?.includes(q.answer)).map((q) => [q.id, q.question, q.answer])).toEqual([])
    expect(choices.filter((q) => new Set(q.options).size !== q.options?.length).map((q) => [q.id, q.question])).toEqual([])
  })
  it('предложение собирается ровно из данных слов', () => {
    const wrong = exercises.filter((e) => e.type === 'build_sentence'
      && [...(e.words ?? [])].sort().join(' ') !== e.answer.split(' ').sort().join(' '))
    expect(wrong.map((e) => [e.id, e.answer])).toEqual([])
  })
  it('в задании с пропуском ровно один пропуск', () => {
    const wrong = exercises.filter((e) => e.type === 'fill_blank' && e.question?.split('___').length !== 2)
    expect(wrong.map((e) => [e.id, e.question, e.answer])).toEqual([])
  })
})
