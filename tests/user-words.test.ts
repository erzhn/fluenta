import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls: { method: string; args: unknown[] }[] = []
const results: { data?: unknown; error?: { code: string } | null }[] = []

// Цепочка запросов Supabase: записывает вызовы и по очереди отдаёт заготовленные ответы.
vi.mock('@/lib/supabase', () => {
  const chain: unknown = new Proxy({}, {
    get: (_target, method: string) => {
      if (method === 'then') {
        const result = { data: [], error: null, ...results.shift() }
        return (resolve: (value: unknown) => void) => resolve(result)
      }
      return (...args: unknown[]) => { calls.push({ method, args }); return chain }
    },
  })
  return { supabase: { from: () => chain, auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) } } }
})

const { addWords, exactly, removeWord } = await import('@/lib/user-words')

beforeEach(() => { calls.length = 0; results.length = 0 })

it('слово удаляется без учёта регистра, а спецсимволы поиска не действуют', async () => {
  await removeWord(' Break the ice ')
  expect(calls).toContainEqual({ method: 'ilike', args: ['word', 'Break the ice'] })
  expect(exactly('100%_a\\b')).toBe('100\\%\\_a\\\\b')
})

describe('addWords', () => {
  const words = [{ word: 'Hope', translation: 'надежда' }, { word: 'trip', translation: 'поездка' }]

  it('не добавляет сохранённое слово в другом регистре', async () => {
    results.push({ data: [{ word: 'hope' }] })
    await expect(addWords(words)).resolves.toBe(1)
    expect(calls.find((c) => c.method === 'insert')?.args[0]).toMatchObject([{ word: 'trip' }])
  })
  it('слово из соседней вкладки не мешает добавить остальные', async () => {
    results.push({ data: [] }, { error: { code: '23505' } }, { error: { code: '23505' } }, {})
    await expect(addWords(words)).resolves.toBe(1)
  })
  it('другой сбой базы не выдаётся за успех', async () => {
    results.push({ data: [] }, { error: { code: '42501' } })
    await expect(addWords(words)).rejects.toMatchObject({ code: '42501' })
  })
})
