'use client'
import { useState, useEffect } from 'react'
import { Chip } from '@/components/ui/Chip'
import { Progress } from '@/components/ui/Progress'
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
  unlocked: boolean
  progress: number
  total: number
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
      id: 'first-lesson', title: 'Первый шаг', icon: Target,
      description: 'Заверши свой первый урок',
      unlocked: s.lessonsCompleted >= 1,
      progress: Math.min(s.lessonsCompleted, 1), total: 1,
    },
    {
      id: 'lessons-10', title: '10 уроков', icon: BookOpen,
      description: 'Заверши 10 уроков',
      unlocked: s.lessonsCompleted >= 10,
      progress: Math.min(s.lessonsCompleted, 10), total: 10,
    },
    {
      id: 'lessons-50', title: '50 уроков', icon: GraduationCap,
      description: 'Заверши 50 уроков',
      unlocked: s.lessonsCompleted >= 50,
      progress: Math.min(s.lessonsCompleted, 50), total: 50,
    },
    {
      id: 'week-streak', title: 'Неделя подряд', icon: Flame,
      description: 'Занимайся 7 дней подряд',
      unlocked: s.streak >= 7,
      progress: Math.min(s.streak, 7), total: 7,
    },
    {
      id: 'month-streak', title: 'Месяц подряд', icon: Trophy,
      description: 'Занимайся 30 дней подряд',
      unlocked: s.streak >= 30,
      progress: Math.min(s.streak, 30), total: 30,
    },
    {
      id: 'vocab-10', title: 'Словарный старт', icon: PenLine,
      description: 'Добавь 10 слов в словарь',
      unlocked: s.vocabCount >= 10,
      progress: Math.min(s.vocabCount, 10), total: 10,
    },
    {
      id: 'vocab-50', title: 'Словарный запас', icon: Library,
      description: 'Добавь 50 слов в словарь',
      unlocked: s.vocabCount >= 50,
      progress: Math.min(s.vocabCount, 50), total: 50,
    },
    {
      id: 'xp-500', title: 'Первые 500 XP', icon: Zap,
      description: 'Набери 500 XP',
      unlocked: s.xp >= 500,
      progress: Math.min(s.xp, 500), total: 500,
    },
    {
      id: 'xp-2000', title: '2000 XP', icon: Gem,
      description: 'Набери 2000 XP',
      unlocked: s.xp >= 2000,
      progress: Math.min(s.xp, 2000), total: 2000,
    },
    {
      id: 'xp-5000', title: 'Мастер XP', icon: Crown,
      description: 'Набери 5000 XP',
      unlocked: s.xp >= 5000,
      progress: Math.min(s.xp, 5000), total: 5000,
    },
    {
      id: 'level-a2', title: 'Уровень A2', icon: Star,
      description: 'Достигни уровня A2',
      unlocked: lvlIdx >= 1,
      progress: Math.min(lvlIdx, 1), total: 1,
    },
    {
      id: 'level-b1', title: 'Уровень B1', icon: Sparkles,
      description: 'Достигни уровня B1',
      unlocked: lvlIdx >= 2,
      progress: Math.min(lvlIdx, 2), total: 2,
    },
    {
      id: 'level-b2', title: 'Уровень B2', icon: Rocket,
      description: 'Достигни уровня B2',
      unlocked: lvlIdx >= 3,
      progress: Math.min(lvlIdx, 3), total: 3,
    },
    {
      id: 'level-c1', title: 'Уровень C1', icon: Medal,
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
    <div className="max-w-3xl mx-auto pb-8">
      <PageHero title="Достижения" subtitle={`${unlocked} из ${badges.length} получено`} />
      <Progress value={unlocked / badges.length} label="Получено достижений" track="bg-secondary" />

      <div className="flex gap-2 mt-6 mb-4">
        {(['all', 'unlocked', 'locked'] as const).map((f) => (
          <Chip key={f} tone="dark" active={filter === f} onClick={() => setFilter(f)}>
            {f === 'all' ? 'Все' : f === 'unlocked' ? 'Получены' : 'Впереди'}
          </Chip>
        ))}
      </div>

      {displayed.length === 0 && (
        <p className="text-muted-foreground py-8">
          {filter === 'unlocked' ? 'Пока пусто. Первое достижение дадут за первый урок.' : 'Все достижения получены!'}
        </p>
      )}
      <ul className="grid sm:grid-cols-2 gap-3">
        {displayed.map((badge) => (
          <li key={badge.id} className={`flex items-center gap-4 rounded-3xl p-4 ${badge.unlocked ? 'bg-tint-green' : 'bg-card'}`}>
            <span className={`w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center bg-background ${badge.unlocked ? 'text-success' : 'text-muted-foreground'}`}>
              {badge.unlocked ? <badge.icon className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </span>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold">{badge.title}</h2>
              <p className={`text-sm ${badge.unlocked ? 'text-on-green' : 'text-muted-foreground'}`}>{badge.description}</p>
              {!badge.unlocked && (
                <div className="flex items-center gap-3 mt-2">
                  <Progress value={badge.progress / badge.total} label={badge.title} className="flex-1" />
                  <span className="text-sm text-muted-foreground">{badge.progress.toLocaleString('ru-RU')} / {badge.total.toLocaleString('ru-RU')}</span>
                </div>
              )}
            </div>
            {badge.unlocked && <Check className="w-5 h-5 text-success" strokeWidth={2.5} aria-label="Получено" />}
          </li>
        ))}
      </ul>
    </div>
  )
}
