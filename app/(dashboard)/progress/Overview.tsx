'use client'

import { useState, useEffect } from 'react'
import { ArrowRight, Bookmark, BookOpen, Flame, GraduationCap, Lock, MessageSquare, Zap, type LucideIcon } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { AIInsight } from '@/components/ui/AIInsight'
import { Progress } from '@/components/ui/Progress'
import { CountUp } from '@/components/ui/CountUp'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/components/ProfileProvider'
import { CALENDAR_DAYS, StreakCalendar } from '@/components/StreakCalendar'
import { ProgressPrediction } from '@/components/ProgressPrediction'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import Link from 'next/link'
import { completedLessonIds, countRows, loadActivity, type DayActivity } from '@/lib/activity'
import { listConversations, type ConversationPreview } from '@/lib/chat-history'
import { localDate, localDateOffset } from '@/lib/date'
import { getLevelFromXP } from '@/lib/gamification'
import { LESSONS } from '@/lib/lessons-data'
import { LEVELS, toLevel } from '@/lib/levels'
import { DAYS, LESSONS_FORMS, plural, WORDS } from '@/lib/plural'
import { lastDates } from '@/lib/streak'
import { MinutesChart } from './MinutesChart'

function relativeDate(iso: string): string {
  const day = localDate(new Date(iso))
  if (day === localDate()) return 'Сегодня'
  if (day === localDateOffset(-1)) return 'Вчера'
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

const RECENT_LIMIT = 5

interface Stats {
  words: number
  dialogs: number
  lessons: Set<string>
  activity: Map<string, DayActivity>
  recent: ConversationPreview[]
}

export function Overview() {
  const { userId, profile, profileLoaded } = useProfile()
  const [stats, setStats] = useState<Stats | null>(null)
  const [failed, setFailed] = useState(false)
  const { generate, loading: aiLoading } = useAIGenerate()
  const [insight, setInsight] = useState<{ insight: string; focus: string } | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    Promise.all([
      countRows('vocabulary', userId),
      countRows('ai_conversations', userId),
      completedLessonIds(userId),
      loadActivity(userId, lastDates(CALENDAR_DAYS)[0]),
      listConversations(userId, RECENT_LIMIT),
    ])
      .then(([words, dialogs, lessons, activity, recent]) => {
        if (active) setStats({ words, dialogs, lessons, activity, recent })
      })
      .catch((error) => {
        console.error('[progress]', error)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [userId])

  if (failed) return <p role="alert" className="text-center text-muted-foreground py-24">Не удалось загрузить прогресс. Обнови страницу.</p>
  if (!profileLoaded || !stats) return <Spinner />

  const xp = profile?.xp ?? 0
  const streak = profile?.streak ?? 0
  const level = toLevel(profile?.cefr_level)
  const xpLevel = getLevelFromXP(xp)
  const lessonsCount = stats.lessons.size
  const week = lastDates(7).map((date) => ({ date, minutes: stats.activity.get(date)?.minutes ?? 0 }))
  const weekMinutes = week.reduce((sum, d) => sum + d.minutes, 0)
  const course = LEVELS.map((lv) => {
    const lessons = LESSONS.filter((l) => l.level === lv)
    return { level: lv, total: lessons.length, done: lessons.filter((l) => stats.lessons.has(l.id)).length }
  })
  const currentCourse = course.find((c) => c.level === level)!

  async function getInsight() {
    setInsight(await generate<{ insight: string; focus: string }>(
      'progress_insight', `xp:${xp},streak:${streak},level:${level},lessons:${lessonsCount}`, level,
    ))
  }

  const achievements: { icon: LucideIcon; title: string; unlocked: boolean; look: string }[] = [
    { icon: MessageSquare, title: 'Первый диалог', unlocked: stats.dialogs >= 1, look: 'bg-tint-blue text-on-blue' },
    { icon: BookOpen, title: '10 слов', unlocked: stats.words >= 10, look: 'bg-tint-yellow text-on-yellow' },
    { icon: Flame, title: '7 дней подряд', unlocked: streak >= 7, look: 'bg-tint-coral text-on-coral' },
    { icon: GraduationCap, title: '5 уроков', unlocked: lessonsCount >= 5, look: 'bg-tint-green text-on-green' },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-8">
      <PageHero title="Мой прогресс" />

      <div className="grid grid-cols-2 gap-3 !mt-0">
        <section aria-label="Опыт" className="col-span-2 bg-tint-blue rounded-3xl p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <p className="text-[40px] leading-none font-bold"><CountUp value={xp} /> XP</p>
            <Zap className="w-6 h-6 text-primary" />
          </div>
          <p className="text-on-blue mt-2 mb-4">
            Уровень {xpLevel.level}, {xpLevel.name}. Ещё {(xpLevel.next - xpLevel.current).toLocaleString('ru-RU')} XP до следующего
          </p>
          <Progress value={xpLevel.current / xpLevel.next} label="До следующего уровня" />
        </section>
        <Tile icon={Flame} value={streak} label={`${plural(streak, DAYS)} подряд`} look="bg-tint-yellow text-on-yellow" />
        <Tile icon={BookOpen} value={lessonsCount} label={plural(lessonsCount, LESSONS_FORMS)} look="bg-tint-green text-on-green" />
        <Tile icon={Bookmark} value={stats.words} label={`${plural(stats.words, WORDS)} в словаре`} look="bg-card text-muted-foreground" />
        <Tile icon={MessageSquare} value={stats.dialogs} label={`${plural(stats.dialogs, ['диалог', 'диалога', 'диалогов'])} с Zhan`} look="bg-card text-muted-foreground" />
      </div>

      <MinutesChart days={week} />

      <section>
        <h2 className="text-xl mb-4">Уроки по уровням</h2>
        <ul className="space-y-3.5">
          {course.map((c) => (
            <li key={c.level} className="flex items-center gap-4">
              <span className={`w-7 font-semibold ${c.level === level ? 'text-primary' : ''}`}>{c.level}</span>
              <Progress value={c.done / c.total} label={`Уроки ${c.level}`} track="bg-secondary" className="flex-1" />
              <span className="w-16 text-right text-sm text-muted-foreground">{c.done} из {c.total}</span>
            </li>
          ))}
        </ul>
      </section>

      <ProgressPrediction
        lessonsLeft={currentCourse.total - currentCourse.done}
        currentLevel={level}
        dailyAvgMinutes={Math.round(weekMinutes / week.length)}
      />

      <StreakCalendar activity={stats.activity} />

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl">Достижения</h2>
          <Link href="/achievements" className="inline-flex items-center gap-1 font-medium text-primary">Все<ArrowRight className="w-4 h-4" /></Link>
        </div>
        <ul className="grid grid-cols-4 gap-2 text-center text-sm">
          {achievements.map((a) => (
            <li key={a.title} className={a.unlocked ? '' : 'text-muted-foreground'}>
              <span className={`w-14 h-14 rounded-2xl mx-auto mb-2 flex items-center justify-center ${a.unlocked ? a.look : 'bg-card'}`}>
                {a.unlocked ? <a.icon className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
              </span>
              {a.title}<span className="sr-only">{a.unlocked ? ', получено' : ', ещё не получено'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xl">Недавние диалоги</h2>
          <Link href="/ai-tutor" className="inline-flex items-center gap-1 font-medium text-primary">В чат<ArrowRight className="w-4 h-4" /></Link>
        </div>
        {stats.recent.length === 0 ? (
          <p className="text-muted-foreground">Пока нет диалогов. Поговори с Zhan, и чат появится здесь.</p>
        ) : (
          <ul>
            {stats.recent.map((conv) => (
              <li key={conv.id} className="border-t border-border first:border-t-0">
                <Link href={`/ai-tutor?chat=${conv.id}`} className="flex items-center gap-4 py-3.5 hover:text-primary">
                  <span className="flex-1 min-w-0 font-medium truncate">{conv.title || 'Диалог с Zhan'}</span>
                  <span className="text-sm text-muted-foreground">{relativeDate(conv.updated_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AIInsight title="Анализ прогресса" hint="Zhan посмотрит на твои результаты и подскажет, на что обратить внимание."
        loading={aiLoading} result={insight && { text: insight.insight, tip: insight.focus }}
        onRequest={() => void getInsight()} onReset={() => setInsight(null)} />
    </div>
  )
}

function Tile({ icon: Icon, value, label, look }: { icon: LucideIcon; value: number; label: string; look: string }) {
  return (
    <div className={`rounded-3xl p-5 ${look}`}>
      <div className="flex items-start justify-between">
        <span className="text-[40px] leading-none font-bold text-foreground"><CountUp value={value} /></span>
        <Icon className="w-6 h-6" />
      </div>
      <p className="mt-2">{label}</p>
    </div>
  )
}
