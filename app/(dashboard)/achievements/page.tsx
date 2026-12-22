'use client'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useProfile } from '@/components/ProfileProvider'
import { Spinner } from '@/components/ui/Spinner'
import { completedLessonIds, countRows } from '@/lib/activity'
import { LEVELS, toLevel, type Level } from '@/lib/levels'
import {
  Target, BookOpen, GraduationCap, Flame, Trophy, PenLine, Library,
  Zap, Gem, Crown, Star, Sparkles, Rocket, Medal, Lock, Check,
  type LucideIcon,
} from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'

interface Badge {
  id: string
  title: string
  description: string
  icon: LucideIcon
  color: string
  unlocked: boolean
  progress?: number
  total?: number
}

interface UserStats {
  xp: number
  streak: number
  level: Level
  lessonsCompleted: number
  vocabCount: number
}

function buildBadges(s: UserStats): Badge[] {
  const lvlIdx = LEVELS.indexOf(s.level)

  return [
    {
      id: 'first-lesson', title: 'Первый шаг', icon: Target, color: '#6366f1',
      description: 'Заверши свой первый урок',
      unlocked: s.lessonsCompleted >= 1,
      progress: Math.min(s.lessonsCompleted, 1), total: 1,
    },
    {
      id: 'lessons-10', title: '10 уроков', icon: BookOpen, color: '#8b5cf6',
      description: 'Заверши 10 уроков',
      unlocked: s.lessonsCompleted >= 10,
      progress: Math.min(s.lessonsCompleted, 10), total: 10,
    },
    {
      id: 'lessons-50', title: '50 уроков', icon: GraduationCap, color: '#6366f1',
      description: 'Заверши 50 уроков',
      unlocked: s.lessonsCompleted >= 50,
      progress: Math.min(s.lessonsCompleted, 50), total: 50,
    },
    {
      id: 'week-streak', title: 'Неделя подряд', icon: Flame, color: '#f59e0b',
      description: 'Занимайся 7 дней подряд',
      unlocked: s.streak >= 7,
      progress: Math.min(s.streak, 7), total: 7,
    },
    {
      id: 'month-streak', title: 'Месяц подряд', icon: Trophy, color: '#f59e0b',
      description: 'Занимайся 30 дней подряд',
      unlocked: s.streak >= 30,
      progress: Math.min(s.streak, 30), total: 30,
    },
    {
      id: 'vocab-10', title: 'Словарный старт', icon: PenLine, color: '#10b981',
      description: 'Добавь 10 слов в словарь',
      unlocked: s.vocabCount >= 10,
      progress: Math.min(s.vocabCount, 10), total: 10,
    },
    {
      id: 'vocab-50', title: 'Словарный запас', icon: Library, color: '#8b5cf6',
      description: 'Добавь 50 слов в словарь',
      unlocked: s.vocabCount >= 50,
      progress: Math.min(s.vocabCount, 50), total: 50,
    },
    {
      id: 'xp-500', title: 'Первые 500 XP', icon: Zap, color: '#6366f1',
      description: 'Набери 500 XP',
      unlocked: s.xp >= 500,
      progress: Math.min(s.xp, 500), total: 500,
    },
    {
      id: 'xp-2000', title: '2000 XP', icon: Gem, color: '#06b6d4',
      description: 'Набери 2000 XP',
      unlocked: s.xp >= 2000,
      progress: Math.min(s.xp, 2000), total: 2000,
    },
    {
      id: 'xp-5000', title: 'Мастер XP', icon: Crown, color: '#f59e0b',
      description: 'Набери 5000 XP',
      unlocked: s.xp >= 5000,
      progress: Math.min(s.xp, 5000), total: 5000,
    },
    {
      id: 'level-a2', title: 'Уровень A2', icon: Star, color: '#3b82f6',
      description: 'Достигни уровня A2',
      unlocked: lvlIdx >= 1,
      progress: Math.min(lvlIdx, 1), total: 1,
    },
    {
      id: 'level-b1', title: 'Уровень B1', icon: Sparkles, color: '#8b5cf6',
      description: 'Достигни уровня B1',
      unlocked: lvlIdx >= 2,
      progress: Math.min(lvlIdx, 2), total: 2,
    },
    {
      id: 'level-b2', title: 'Уровень B2', icon: Rocket, color: '#6366f1',
      description: 'Достигни уровня B2',
      unlocked: lvlIdx >= 3,
      progress: Math.min(lvlIdx, 3), total: 3,
    },
    {
      id: 'level-c1', title: 'Уровень C1', icon: Medal, color: '#ef4444',
      description: 'Достигни уровня C1',
      unlocked: lvlIdx >= 4,
      progress: Math.min(lvlIdx, 4), total: 4,
    },
  ]
}

export default function AchievementsPage() {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all')
  const { userId, profile, profileLoaded } = useProfile()
  const [counts, setCounts] = useState<{ lessons: number; words: number } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!userId) return
    let active = true
    Promise.all([completedLessonIds(userId), countRows('vocabulary', userId)])
      .then(([lessons, words]) => { if (active) setCounts({ lessons: lessons.size, words }) })
      .catch((error) => {
        console.error('[achievements]', error)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [userId])

  if (failed) return <p role="alert" className="text-center text-muted-foreground py-24">Не удалось загрузить достижения. Обнови страницу.</p>
  if (!profileLoaded || !counts) return <Spinner />

  const badges = buildBadges({
    xp: profile?.xp ?? 0,
    streak: profile?.streak ?? 0,
    level: toLevel(profile?.cefr_level),
    lessonsCompleted: counts.lessons,
    vocabCount: counts.words,
  })

  const unlocked = badges.filter(b => b.unlocked).length
  const displayed = badges.filter(b =>
    filter === 'all' ? true : filter === 'unlocked' ? b.unlocked : !b.unlocked
  )

  return (
    <div className="max-w-4xl mx-auto pb-8">
      <div className="mb-8">
        <PageHero title="Достижения" icon={Trophy} accent="#eab308" motif="bars"
          subtitle={<>{unlocked} из {badges.length} получено</>} />
        <div className="mt-3 h-2 bg-secondary rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${badges.length ? (unlocked / badges.length) * 100 : 0}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #6366f1, #8b5cf6, #06b6d4)' }}
          />
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {(['all', 'unlocked', 'locked'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border min-h-[44px] ${
              filter === f
                ? 'bg-primary-solid border-primary-solid text-white'
                : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}>
            {f === 'all' ? 'Все' : f === 'unlocked' ? 'Получены' : 'Впереди'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {displayed.map((badge, i) => (
          <motion.div
            key={badge.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className={`relative p-5 rounded-2xl border text-center transition-all ${
              badge.unlocked
                ? 'bg-secondary border-border hover:border-primary/40'
                : 'bg-muted border-border opacity-60'
            }`}>

            <div className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center"
              style={{
                background: badge.unlocked ? `${badge.color}20` : 'var(--border)',
                border: `1.5px solid ${badge.unlocked ? badge.color + '40' : 'var(--border)'}`,
              }}>
              {badge.unlocked
                ? <badge.icon className="w-7 h-7" strokeWidth={1.75} style={{ color: badge.color }} />
                : <Lock className="w-6 h-6 text-muted-foreground" strokeWidth={1.75} />}
            </div>

            <p className="text-foreground text-sm font-semibold mb-1">{badge.title}</p>
            <p className="text-muted-foreground text-xs leading-relaxed">{badge.description}</p>

            {badge.progress !== undefined && badge.total !== undefined && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>{badge.progress.toLocaleString('ru-RU')}</span>
                  <span>{badge.total.toLocaleString('ru-RU')}</span>
                </div>
                <div className="h-1 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${(badge.progress / badge.total) * 100}%`, background: badge.color }} />
                </div>
              </div>
            )}

            {badge.unlocked && (
              <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-green-500
                flex items-center justify-center text-white shadow-lg shadow-green-500/30">
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}
