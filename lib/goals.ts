export const GOALS = [
  { id: 'general',      label: 'Общее развитие' },
  { id: 'conversation', label: 'Разговорный английский' },
  { id: 'travel',       label: 'Путешествия' },
  { id: 'business',     label: 'Деловой английский' },
  { id: 'exam',         label: 'Подготовка к экзаменам' },
  { id: 'it',           label: 'IT и технологии' },
] as const

export type Goal = (typeof GOALS)[number]['id']

export const GOAL_PROMPTS: Record<Goal, string> = {
  general: 'общее улучшение английского',
  conversation: 'разговорный английский',
  travel: 'английский для путешествий',
  business: 'деловой английский',
  exam: 'подготовка к IELTS и другим экзаменам',
  it: 'английский для IT и технологий',
}

// Раньше разные экраны сохраняли одну и ту же цель под разными значениями.
const LEGACY: Record<string, Goal> = {
  tourist: 'travel',
  ielts: 'exam',
  'Академические цели': 'exam',
  'Медиа и развлечения': 'general',
}

export function isGoal(value: unknown): value is Goal {
  return GOALS.some((g) => g.id === value)
}

export function normalizeGoal(value: string | null | undefined): Goal {
  if (!value) return 'general'
  if (isGoal(value)) return value
  return LEGACY[value] ?? GOALS.find((g) => g.label === value)?.id ?? 'general'
}
