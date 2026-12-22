import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LEVEL_FILLS, LEVELS } from '@/lib/levels'

/** Контраст с белым текстом по формуле WCAG. */
function onWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}

describe('белый текст на кнопках читается', () => {
  it.each(LEVELS)('уровень %s', (level) => {
    expect(onWhite(LEVEL_FILLS[level])).toBeGreaterThanOrEqual(4.5)
  })
  it('основная кнопка в тёмной теме', () => {
    const css = readFileSync('app/globals.css', 'utf8')
    const dark = css.slice(css.indexOf('\n.dark {'))
    const color = /--primary-solid:\s*(#[0-9A-Fa-f]{6})/.exec(dark)?.[1]
    expect(onWhite(color ?? '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
})
