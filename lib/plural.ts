/** plural(4, ['день', 'дня', 'дней']) → 'дня' */
export function plural(n: number, [one, few, many]: readonly [string, string, string]): string {
  const abs = Math.abs(n)
  const tens = abs % 100
  const units = abs % 10
  if (tens >= 11 && tens <= 14) return many
  if (units === 1) return one
  if (units >= 2 && units <= 4) return few
  return many
}

export const DAYS = ['день', 'дня', 'дней'] as const
export const WORDS = ['слово', 'слова', 'слов'] as const
export const LESSONS_FORMS = ['урок', 'урока', 'уроков'] as const
export const MINUTES = ['минута', 'минуты', 'минут'] as const

export function count(n: number, forms: readonly [string, string, string]): string {
  return `${n.toLocaleString('ru-RU')} ${plural(n, forms)}`
}
