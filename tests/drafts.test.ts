import { afterEach, expect, it, vi } from 'vitest'
import { readDraft, writeDraft } from '@/lib/drafts'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('черновик сохраняется отдельно для каждого аккаунта и переживает сбой хранилища', () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
  writeDraft('u1', 'essay', { text: 'Hello' })
  expect(readDraft('u1', 'essay')).toEqual({ text: 'Hello' })
  expect(readDraft('u2', 'essay')).toBeNull()

  for (const key of store.keys()) store.set(key, '{broken')
  expect(readDraft('u1', 'essay')).toBeNull()

  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('localStorage', { setItem: () => { throw new Error('full') } })
  expect(() => writeDraft('u1', 'essay', 'x')).not.toThrow()
})
