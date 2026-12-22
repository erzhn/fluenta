export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const
export type Level = (typeof LEVELS)[number]

export const LEVEL_LABELS: Record<Level, string> = {
  A1: 'Начинающий',
  A2: 'Элементарный',
  B1: 'Средний',
  B2: 'Выше среднего',
  C1: 'Продвинутый',
}

/** В базе допустим ещё и C2, но уроков для него нет, поэтому показываем C1. */
export function toLevel(value: string | null | undefined): Level {
  if (value === 'C2') return 'C1'
  return LEVELS.find((l) => l === value) ?? 'A1'
}
