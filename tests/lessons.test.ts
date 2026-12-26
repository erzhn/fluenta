import { describe, expect, it } from 'vitest'
import { getLevelFromXP } from '@/lib/gamification'
import { isLessonUnlocked, isModuleLessonUnlocked, nextLesson, totalMinutes, xpForLesson } from '@/lib/lesson-progress'
import { LESSONS } from '@/lib/lessons-data'
import { pickQuestions, QUESTIONS, QUESTIONS_PER_LEVEL, resultLevel } from '@/lib/level-test'

const course = [
  { id: 'a1', level: 'A1' }, { id: 'a2', level: 'A1' }, { id: 'b1', level: 'B1' }, { id: 'b2', level: 'B1' }, { id: 'c1', level: 'C1' },
] as const
const done = { score: 100, completedAt: '2026-12-20' }

describe('открытие уроков', () => {
  it('новичку открыт только первый урок', () => {
    expect(course.filter((l) => isLessonUnlocked(course, l.id, {}, 'A1')).map((l) => l.id)).toEqual(['a1'])
  })
  it('ученик B1 сразу начинает свой уровень', () => {
    expect(course.filter((l) => isLessonUnlocked(course, l.id, {}, 'B1')).map((l) => l.id)).toEqual(['a1', 'a2', 'b1'])
  })
  it('пройденный урок открывает следующий', () => {
    expect(isLessonUnlocked(course, 'b2', { b1: done }, 'B1')).toBe(true)
  })
  it('уроки модуля идут по порядку order', () => {
    const lessons = [{ id: 'second', order: 2 }, { id: 'first', order: 1 }]
    expect(isModuleLessonUnlocked(lessons, 'second', {})).toBe(false)
    expect(isModuleLessonUnlocked(lessons, 'second', { first: done })).toBe(true)
  })
  it('nextLesson предлагает свой уровень, а не начало курса', () => {
    expect(nextLesson(course, {}, 'B1')?.id).toBe('b1')
    expect(nextLesson(course, { b1: done, b2: done, c1: done }, 'B1')?.id).toBe('a1')
  })
})

it('награда за урок растёт с уровнем', () => {
  expect(xpForLesson('A1')).toBe(50)
  expect(xpForLesson('C1')).toBe(200)
})

it('id уроков не повторяются', () => {
  expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
})

describe('totalMinutes', () => {
  it('складывает длительность уроков', () => {
    expect(totalMinutes([{ duration: '10 мин' }, { duration: '25 мин' }])).toBe(35)
    expect(totalMinutes([])).toBe(0)
  })

  it('у каждого урока курса длительность понятна', () => {
    for (const lesson of LESSONS) expect(totalMinutes([lesson]), lesson.id).toBeGreaterThan(0)
  })
})

describe('getLevelFromXP', () => {
  it('переключает уровень ровно на границе', () => {
    expect(getLevelFromXP(499).level).toBe(0)
    expect(getLevelFromXP(500)).toMatchObject({ level: 1, current: 0, next: 700, progress: 0 })
  })
  it('на последнем уровне прогресс полный', () => {
    expect(getLevelFromXP(50_000).progress).toBe(100)
  })
})

describe('тест уровня', () => {
  it('у каждого вопроса верный ответ есть среди вариантов', () => {
    expect(QUESTIONS.filter((q) => !q.o.includes(q.a))).toEqual([])
  })
  it('берёт одинаковое число вопросов на уровень', () => {
    const picked = pickQuestions()
    expect(picked.filter((q) => q.lvl === 'B1')).toHaveLength(QUESTIONS_PER_LEVEL)
    expect(picked).toHaveLength(QUESTIONS_PER_LEVEL * 5)
  })
  it('уровень растёт, пока верны 3 ответа из 4 подряд по уровням', () => {
    const picked = pickQuestions()
    const answer = (levels: string[]) => picked.map((q) => levels.includes(q.lvl))
    expect(resultLevel(picked, answer([]))).toBe('A1')
    expect(resultLevel(picked, answer(['A1', 'A2', 'B1']))).toBe('B1')
    expect(resultLevel(picked, answer(['A1', 'C1']))).toBe('A1')
    expect(resultLevel(picked, picked.map(() => true))).toBe('C1')
  })
})
