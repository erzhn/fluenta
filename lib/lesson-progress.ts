import { LEVELS, type Level } from './levels'

export interface LessonResult { score: number; completedAt: string }
export type CompletedLessons = Record<string, LessonResult>

/** Доля верных ответов в тесте, с которой урок засчитан. */
export const PASS_THRESHOLD = 0.8

const LESSON_XP: Record<Level, number> = { A1: 50, A2: 75, B1: 100, B2: 150, C1: 200 }
export const xpForLesson = (level: Level) => LESSON_XP[level]

/** Уровень зашит в начале id: a1-1-1. Уроки модулей гостю недоступны. */
export const lessonLevel = (id: string): Level => LEVELS.find((level) => id.startsWith(`${level.toLowerCase()}-`)) ?? 'A1'

/** Сколько минут займут уроки. Длительность записана строкой: «10 мин». */
export const totalMinutes = (lessons: readonly { duration: string }[]) =>
  lessons.reduce((sum, lesson) => sum + parseInt(lesson.duration, 10), 0)

interface CourseLesson { id: string; level: Level }

/**
 * Урок основного курса открыт, если пройден предыдущий. Уровни ниже своего
 * открыты целиком, а свой уровень можно начать сразу с первого урока.
 */
export function isLessonUnlocked(
  lessons: readonly CourseLesson[], id: string, completed: CompletedLessons, userLevel: Level,
): boolean {
  const idx = lessons.findIndex((l) => l.id === id)
  if (idx < 0) return false
  if (idx === 0 || completed[id] || completed[lessons[idx - 1].id]) return true
  const rank = LEVELS.indexOf(lessons[idx].level)
  const userRank = LEVELS.indexOf(userLevel)
  const startsLevel = lessons[idx - 1].level !== lessons[idx].level
  return rank < userRank || (startsLevel && rank === userRank)
}

/** Уроки модуля проходятся по порядку. */
export function isModuleLessonUnlocked(
  lessons: readonly { id: string; order: number }[], id: string, completed: CompletedLessons,
): boolean {
  const sorted = [...lessons].sort((a, b) => a.order - b.order)
  const idx = sorted.findIndex((l) => l.id === id)
  if (idx < 0) return false
  return idx === 0 || Boolean(completed[id] || completed[sorted[idx - 1].id])
}

/** Следующий урок: первый непройденный на своём уровне, затем выше, затем ниже. */
export function nextLesson<T extends CourseLesson>(
  lessons: readonly T[], completed: CompletedLessons, userLevel: Level,
): T | undefined {
  const open = lessons.filter((l) => !completed[l.id])
  const userRank = LEVELS.indexOf(userLevel)
  return open.find((l) => LEVELS.indexOf(l.level) >= userRank) ?? open[0]
}
