import { describe, expect, it } from 'vitest'
import { matchesAnswer, sameAnswer } from '@/lib/answers'
import { COLLOCATIONS } from '@/lib/collocations-data'
import { IDIOMS } from '@/lib/idioms-data'
import { LESSONS } from '@/lib/lessons-data'
import { QUESTIONS } from '@/lib/level-test'
import { LISTENING_POOL } from '@/lib/listening-data'
import { ALL_MODULE_LESSONS, type ModuleLesson } from '@/lib/modules-data'
import { getAllPhrasalVerbs } from '@/lib/phrasal-verbs-data'
import { SHADOW_PHRASES } from '@/lib/pronunciation-data'
import { READING_POOL } from '@/lib/reading-data'
import { VOCABULARY } from '@/lib/vocabulary-data'

const lessons: (typeof LESSONS[number] | ModuleLesson)[] = [...LESSONS, ...ALL_MODULE_LESSONS]
const repeats = (items: string[]) => {
  const keys = items.map((item) => item.trim().toLowerCase())
  return [...new Set(keys.filter((key, i) => keys.indexOf(key) !== i))]
}

describe('уроки', () => {
  it('номер блока всегда означает одну тему', () => {
    const names = new Map<string, string>()
    const mixed = lessons.filter((lesson) => {
      const key = `${'module' in lesson ? lesson.module : lesson.level}-${lesson.block}`
      if (!names.has(key)) names.set(key, lesson.blockName)
      return names.get(key) !== lesson.blockName
    })
    expect(mixed.map((lesson) => lesson.id)).toEqual([])
  })
  it('длительность записана одинаково', () => {
    expect(lessons.filter((lesson) => !/^\d+ мин$/.test(lesson.duration)).map((lesson) => lesson.id)).toEqual([])
  })
  it('допустимые ответы не повторяют основной', () => {
    const extra = lessons.flatMap((lesson) => lesson.exercises
      .filter((e) => e.accept?.some((option) => sameAnswer(option, e.answer))).map((e) => [lesson.id, e.answer]))
    expect(extra).toEqual([])
  })
  it('в заданиях с двумя верными ответами принимаются оба', () => {
    const find = (id: string, text: string) => LESSONS.find((l) => l.id === id)!.exercises.find((e) => e.question?.includes(text))!
    expect(matchesAnswer('whether', find('b1-3-62', 'Are you tired'))).toBe(true)
    expect(matchesAnswer('that', find('b2-1-80', 'It was Tom'))).toBe(true)
    expect(matchesAnswer('apologize', find('b2-3-88', 'insisted'))).toBe(true)
    expect(matchesAnswer('hard', find('b1-5-4', 'That must be'))).toBe(true)
  })
})

it('верный ответ есть среди вариантов чтения, аудирования и теста уровня, варианты не повторяются', () => {
  const questions = [
    ...[...READING_POOL, ...LISTENING_POOL].flatMap((text) => text.questions),
    ...QUESTIONS.map((q) => ({ question: q.q, options: q.o, answer: q.a })),
  ]
  expect(questions.filter((q) => !q.options.includes(q.answer) || new Set(q.options).size !== q.options.length)).toEqual([])
})

it('в подборках нет повторов', () => {
  expect(repeats(IDIOMS.map((x) => x.idiom))).toEqual([])
  expect(repeats(VOCABULARY.map((x) => x.word))).toEqual([])
  expect(repeats(COLLOCATIONS.map((x) => x.collocation))).toEqual([])
  expect(repeats(getAllPhrasalVerbs().map((x) => x.verb))).toEqual([])
})

it('у каждого слова фразы есть транскрипция', () => {
  const wrong = Object.values(SHADOW_PHRASES).flat().filter((p) => p.text.split(' ').length !== p.phonetics.length)
  expect(wrong.map((p) => p.text)).toEqual([])
})
