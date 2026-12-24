import { expect, it } from 'vitest'
import { wrapFocus } from '@/hooks/useDialog'

it('Tab ходит по кругу внутри окна', () => {
  const items = ['first', 'middle', 'last']
  expect(wrapFocus(items, 'last', false)).toBe('first')
  expect(wrapFocus(items, 'first', true)).toBe('last')
  expect(wrapFocus(items, 'middle', false)).toBeNull()
  // Фокус оказался снаружи: возвращаем в окно.
  expect(wrapFocus(items, 'outside', false)).toBe('first')
  expect(wrapFocus(items, null, true)).toBe('last')
  expect(wrapFocus([], null, false)).toBeNull()
})
