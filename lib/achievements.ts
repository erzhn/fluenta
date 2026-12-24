import {
  BookOpen, Crown, Flame, Gem, GraduationCap, Library, Medal, PenLine, Rocket, Sparkles, Star, Target, Trophy, Zap,
  type LucideIcon,
} from 'lucide-react'
import { LEVELS, type Level } from './levels'

export interface LearnerStats { xp: number; streak: number; level: Level; lessons: number; words: number }
export interface Badge { id: string; title: string; description: string; icon: LucideIcon; progress: number; total: number; unlocked: boolean }

/** Все награды. Один и тот же набор показывают «Достижения» и «Прогресс». */
export function buildBadges(stats: LearnerStats): Badge[] {
  const badge = (id: string, title: string, description: string, icon: LucideIcon, value: number, total: number): Badge =>
    ({ id, title, description, icon, total, progress: Math.min(value, total), unlocked: value >= total })
  const level = LEVELS.indexOf(stats.level)

  return [
    badge('first-lesson', 'Первый шаг', 'Заверши свой первый урок', Target, stats.lessons, 1),
    badge('lessons-10', '10 уроков', 'Заверши 10 уроков', BookOpen, stats.lessons, 10),
    badge('lessons-50', '50 уроков', 'Заверши 50 уроков', GraduationCap, stats.lessons, 50),
    badge('week-streak', 'Неделя подряд', 'Занимайся 7 дней подряд', Flame, stats.streak, 7),
    badge('month-streak', 'Месяц подряд', 'Занимайся 30 дней подряд', Trophy, stats.streak, 30),
    badge('vocab-10', 'Словарный старт', 'Добавь 10 слов в словарь', PenLine, stats.words, 10),
    badge('vocab-50', 'Словарный запас', 'Добавь 50 слов в словарь', Library, stats.words, 50),
    badge('xp-500', 'Первые 500 XP', 'Набери 500 XP', Zap, stats.xp, 500),
    badge('xp-2000', '2000 XP', 'Набери 2000 XP', Gem, stats.xp, 2000),
    badge('xp-5000', 'Мастер XP', 'Набери 5000 XP', Crown, stats.xp, 5000),
    badge('level-a2', 'Уровень A2', 'Достигни уровня A2', Star, level, 1),
    badge('level-b1', 'Уровень B1', 'Достигни уровня B1', Sparkles, level, 2),
    badge('level-b2', 'Уровень B2', 'Достигни уровня B2', Rocket, level, 3),
    badge('level-c1', 'Уровень C1', 'Достигни уровня C1', Medal, level, 4),
  ]
}

/** Коротко для «Прогресса»: две полученные награды и ближайшие следующие. */
export function nearestBadges(badges: Badge[], count: number): Badge[] {
  const unlocked = badges.filter((b) => b.unlocked)
  const next = badges.filter((b) => !b.unlocked).sort((a, b) => b.progress / b.total - a.progress / a.total)
  return [...unlocked.slice(-Math.max(2, count - next.length)), ...next].slice(0, count)
}
