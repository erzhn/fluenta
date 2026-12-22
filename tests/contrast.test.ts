import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Theme = 'light' | 'dark'
const css = readFileSync('app/globals.css', 'utf8')
const darkStart = css.indexOf('\n.dark {')
const themes = { light: css.slice(0, darkStart), dark: css.slice(darkStart) }

function token(theme: Theme, name: string): string {
  const color = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(themes[theme])?.[1]
  if (!color) throw new Error(`нет цвета --${name} в теме ${theme}`)
  return color
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Контраст двух цветов по формуле WCAG. */
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe('белый текст на кнопках читается', () => {
  it.each(['light', 'dark'] as const)('основная кнопка, тема %s', (theme) => {
    expect(contrast(token(theme, 'primary-solid'), '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
})

describe.each(['light', 'dark'] as const)('текст темы %s читается', (theme) => {
  it.each([
    ['foreground', 'background'], ['foreground', 'card'], ['foreground', 'secondary'],
    ['muted-foreground', 'background'], ['muted-foreground', 'card'], ['muted-foreground', 'secondary'],
    ['primary', 'background'], ['primary', 'card'], ['primary', 'tint-yellow'],
    ['destructive', 'background'], ['destructive', 'card'],
    ['foreground', 'tint-blue'], ['foreground', 'tint-yellow'], ['foreground', 'tint-green'], ['foreground', 'tint-coral'],
    ['primary', 'tint-blue'], ['success', 'background'], ['success', 'card'], ['success', 'tint-green'], ['success', 'tint-coral'],
    ['warning', 'background'], ['warning', 'card'], ['warning', 'tint-yellow'], ['destructive', 'tint-coral'],
    ['muted-foreground', 'tint-blue'], ['on-blue', 'tint-blue'], ['on-yellow', 'tint-yellow'], ['on-green', 'tint-green'], ['on-coral', 'tint-coral'],
  ])('%s на %s', (text, background) => {
    expect(contrast(token(theme, text), token(theme, background))).toBeGreaterThanOrEqual(4.5)
  })
})
