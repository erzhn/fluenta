import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { extractJSON } from '@/lib/server/json'
import { hitMemoryLimit } from '@/lib/server/rate-limit'
import { isPublicPath } from '@/proxy'

describe('extractJSON', () => {
  it('достаёт объект из текста с разметкой', () => {
    expect(extractJSON('Вот ответ:\n```json\n{"a": {"b": 1}}\n```')).toEqual({ a: { b: 1 } })
  })
  it('бросает ошибку на ответ без объекта и на обрезанный JSON', () => {
    expect(() => extractJSON('извините')).toThrow()
    expect(() => extractJSON('{"a": {"b": 1}')).toThrow()
  })
})

it('лимит запросов отдельный для каждого пользователя и сбрасывается через минуту', () => {
  const hits = Array.from({ length: 4 }, () => hitMemoryLimit('user-a', 3, 0))
  expect(hits).toEqual([true, true, true, false])
  expect(hitMemoryLimit('user-b', 3, 0)).toBe(true)
  expect(hitMemoryLimit('user-a', 3, 60_000)).toBe(true)
})

it('без входа закрыты все разделы, кроме уроков', () => {
  const sections = readdirSync('app/(dashboard)', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `/${e.name}`)
  expect(sections.filter(isPublicPath)).toEqual(['/lessons'])
  expect(['/', '/auth/login', '/lessons', '/api/ai/chat'].every(isPublicPath)).toBe(true)
  expect(['/dashboard', '/profile/edit'].some(isPublicPath)).toBe(false)
  // Неизвестный адрес не ведёт на вход: гость увидит страницу 404.
  expect(['/no-such-page', '/reading-list'].every(isPublicPath)).toBe(true)
})
