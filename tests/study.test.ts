import { describe, expect, it } from 'vitest'
import { nextText as nextListening } from '@/lib/listening-data'
import { nextText as nextReading } from '@/lib/reading-data'
import { LESSONS } from '@/lib/lessons-data'
import { lessonLevel } from '@/lib/lesson-progress'
import { readingSpeed } from '@/lib/reading-speed'
import { shuffle } from '@/lib/shuffle'
import { createStudyClock, MAX_MINUTES } from '@/lib/study-time'
import { claimReward } from '@/lib/xp'

describe('минуты занятий', () => {
  function clockAt(start = 0) {
    let time = start
    const clock = createStudyClock(() => time)
    return { clock, wait: (seconds: number) => { time += seconds * 1000 } }
  }

  it('короткие упражнения не превращаются в 10 минут', () => {
    const { clock, wait } = clockAt()
    let minutes = 0
    for (let i = 0; i < 10; i++) { wait(15); minutes += clock.take() }
    expect(minutes).toBeGreaterThanOrEqual(2)
    expect(minutes).toBeLessThanOrEqual(3)
  })
  it('скрытая вкладка и время до занятия не считаются', () => {
    const { clock, wait } = clockAt()
    wait(600); clock.restart()
    wait(120); clock.pause(); wait(3600); clock.resume(); wait(60)
    expect(clock.take()).toBe(3)
  })
  it('забытая вкладка даёт не больше предела', () => {
    const { clock, wait } = clockAt()
    wait(5 * 3600)
    expect(clock.take()).toBe(MAX_MINUTES)
    expect(clock.take()).toBe(0)
  })
})

it('невозможная скорость чтения не засчитывается', () => {
  expect(readingSpeed(130, 500)).toBeNull()
  expect(readingSpeed(130, 0)).toBeNull()
  expect(readingSpeed(130, 60_000)).toBe(130)
})

it('XP за задание даётся раз в день и отдельно для каждого аккаунта', () => {
  const data = new Map<string, string>()
  const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
  expect(claimReward(storage, 'a', 'text:1', '2026-12-24')).toBe(true)
  expect(claimReward(storage, 'a', 'text:1', '2026-12-24')).toBe(false)
  expect(claimReward(storage, 'a', 'text:2', '2026-12-24')).toBe(true)
  expect(claimReward(storage, 'b', 'text:1', '2026-12-24')).toBe(true)
  expect(claimReward(storage, 'a', 'text:1', '2026-12-25')).toBe(true)
})

it('новый текст всегда отличается от открытого', () => {
  for (const next of [nextReading, nextListening]) {
    for (const level of ['A1', 'A2', 'B1', 'B2', 'C1']) {
      let id = next(level).id
      for (let i = 0; i < 30; i++) {
        const text = next(level, id)
        expect(text.id).not.toBe(id)
        id = text.id
      }
    }
  }
})

it('уровень урока верно читается из id', () => {
  expect(LESSONS.filter((l) => lessonLevel(l.id) !== l.level).map((l) => l.id)).toEqual([])
})

it('shuffle сохраняет все элементы и не меняет исходный список', () => {
  const items = [1, 2, 3, 4, 5]
  expect([...shuffle(items)].sort()).toEqual(items)
  expect(items).toEqual([1, 2, 3, 4, 5])
})
