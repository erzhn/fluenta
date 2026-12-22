export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const
export type Level = (typeof LEVELS)[number]

export const LEVEL_LABELS: Record<Level, string> = {
  A1: 'Начинающий',
  A2: 'Элементарный',
  B1: 'Средний',
  B2: 'Выше среднего',
  C1: 'Продвинутый',
}

export const LEVEL_COLORS: Record<Level, string> = {
  A1: '#10b981',
  A2: '#3b82f6',
  B1: '#8b5cf6',
  B2: '#f59e0b',
  C1: '#ef4444',
}

/** В базе допустим ещё и C2, но уроков для него нет, поэтому показываем C1. */
export function toLevel(value: string | null | undefined): Level {
  if (value === 'C2') return 'C1'
  return LEVELS.find((l) => l === value) ?? 'A1'
}
