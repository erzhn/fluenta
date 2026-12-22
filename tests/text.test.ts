import { describe, expect, it, vi } from 'vitest'
import { normalizeGoal } from '@/lib/goals'
import { count, DAYS, plural } from '@/lib/plural'

vi.mock('@/components/ui/Toast', () => ({ toast: () => {} }))
const { matchScore } = await import('@/lib/speech')

it('plural склоняет русские слова', () => {
  const forms = [0, 1, 2, 4, 5, 11, 14, 21, 112, 122].map((n) => plural(n, DAYS))
  expect(forms).toEqual(['дней', 'день', 'дня', 'дня', 'дней', 'дней', 'дней', 'день', 'дней', 'дня'])
  expect(count(4, DAYS)).toBe('4 дня')
})

it('normalizeGoal понимает старые значения цели', () => {
  expect(normalizeGoal('ielts')).toBe('exam')
  expect(normalizeGoal('Путешествия')).toBe('travel')
  expect(normalizeGoal('что-то ещё')).toBe('general')
  expect(normalizeGoal(null)).toBe('general')
})

describe('matchScore', () => {
  it('не обращает внимания на регистр и знаки', () => {
    expect(matchScore("I'm from Kazakhstan.", 'im from kazakhstan')).toBe(100)
  })
  it('повторённое слово засчитывается один раз', () => {
    expect(matchScore('the cat and the dog', 'the')).toBe(20)
  })
  it('учитывает порядок слов', () => {
    expect(matchScore('one two', 'two one')).toBe(50)
  })
  it('пустая речь даёт ноль', () => {
    expect(matchScore('hello', '')).toBe(0)
  })
})
