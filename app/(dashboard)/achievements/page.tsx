'use client'
import { useState, useEffect } from 'react'
import { Chip } from '@/components/ui/Chip'
import { Progress } from '@/components/ui/Progress'
import { PenCheck } from '@/components/ui/Pen'
import { useProfile } from '@/components/ProfileProvider'
import { Spinner } from '@/components/ui/Spinner'
import { completedLessonIds, countRows } from '@/lib/activity'
import { toLevel } from '@/lib/levels'
import { Lock } from 'lucide-react'
import { buildBadges } from '@/lib/achievements'
import { PageHero } from '@/components/ui/PageHero'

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
    lessons: counts.lessons,
    words: counts.words,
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
      <ul className="grid sm:grid-cols-2 gap-x-10">
        {displayed.map((badge) => (
          <li key={badge.id} className="flex items-center gap-4 border-t border-border py-4">
            <span className={`w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center ${badge.unlocked ? 'bg-marker text-[#1C1633]' : 'bg-card text-muted-foreground'}`}>
              {badge.unlocked ? <badge.icon className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </span>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold">{badge.title}</h2>
              <p className="text-sm text-muted-foreground">{badge.description}</p>
              {!badge.unlocked && (
                <div className="flex items-center gap-3 mt-2">
                  <Progress value={badge.progress / badge.total} label={badge.title} track="bg-secondary" className="flex-1" />
                  <span className="text-sm text-muted-foreground">{badge.progress.toLocaleString('ru-RU')} / {badge.total.toLocaleString('ru-RU')}</span>
                </div>
              )}
            </div>
            {badge.unlocked && <span className="text-pen"><PenCheck /><span className="sr-only">Получено</span></span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
