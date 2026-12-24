import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildBadges, nearestBadges } from '@/lib/achievements'
import { LESSONS } from '@/lib/lessons-data'
import { loadLesson } from '@/lib/load-lesson'
import { MODULE_LESSONS } from '@/lib/modules-data'
import { sectionMetadata } from '@/lib/section-metadata'
import { COURSE, MODULE_COURSES } from '@/lib/server/course'

it('у каждого раздела свои название, описание и канонический адрес', () => {
  const sections = readdirSync('app/(dashboard)', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `/${e.name}`)
  const data = sections.map((path) => sectionMetadata(path as Parameters<typeof sectionMetadata>[0]))
  expect(new Set(data.map((m) => m.title)).size).toBe(sections.length)
  expect(new Set(data.map((m) => m.description)).size).toBe(sections.length)
  expect(data.map((m) => m.alternates?.canonical)).toEqual(sections)
  const missing = sections.filter((path) => {
    const file = `app/(dashboard)${path}/layout.tsx`
    return !existsSync(file) || !readFileSync(file, 'utf8').includes(`sectionMetadata('${path}')`)
  })
  expect(missing).toEqual([])
})

describe('уроки грузятся отдельно от оглавления', () => {
  it('в оглавлении нет текстов', () => {
    expect(COURSE).toHaveLength(LESSONS.length)
    expect(Object.keys(COURSE[0]).sort()).toEqual(['block', 'blockName', 'duration', 'id', 'level', 'order', 'title'])
  })
  it('любой урок из оглавления открывается', async () => {
    const ids = [...COURSE, ...MODULE_COURSES.flatMap((m) => m.lessons)].map((l) => l.id)
    expect(ids).toHaveLength(LESSONS.length + Object.values(MODULE_LESSONS).flat().length)
    expect((await Promise.all(ids.map(loadLesson))).map((l) => l.id)).toEqual(ids)
  })
  it('страницы не подключают тексты уроков напрямую', () => {
    const files = readdirSync('app', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'))
    const heavy = files.filter((f) => /^import (?!type)[^\n]*(lessons-data|modules-data)'/m.test(readFileSync(`app/${f}`, 'utf8')))
    expect(heavy).toEqual([])
  })
})

describe('достижения', () => {
  const stats = { xp: 0, streak: 0, level: 'A1', lessons: 0, words: 0 } as const
  it('новичку показывает четыре ближайшие, опытному и полученные', () => {
    expect(nearestBadges(buildBadges(stats), 4)).toHaveLength(4)
    const some = nearestBadges(buildBadges({ ...stats, xp: 600, lessons: 11 }), 4)
    expect(some.map((b) => b.unlocked)).toEqual([true, true, false, false])
  })
  it('когда получено всё, список не пустеет', () => {
    const all = buildBadges({ xp: 9999, streak: 99, level: 'C1', lessons: 99, words: 99 })
    expect(all.every((b) => b.unlocked)).toBe(true)
    expect(nearestBadges(all, 4)).toHaveLength(4)
  })
})

it('значок вкладки меняет адрес вместе с картинкой, а страница без сети находит его в кэше', () => {
  // Файл app/icon.svg Next.js подключает с хешем. Постоянный адрес в layout вернул бы старый значок из кэша браузера.
  expect(existsSync('app/icon.svg')).toBe(true)
  expect(readFileSync('app/layout.tsx', 'utf8')).not.toMatch(/icons:/)
  for (const file of ['public/sw.js', 'public/offline.html']) expect(readFileSync(file, 'utf8')).toContain('"/icon.svg"')
})
