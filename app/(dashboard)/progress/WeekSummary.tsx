'use client'
import { useEffect, useState } from 'react'
import { AIInsight } from '@/components/ui/AIInsight'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/components/ProfileProvider'
import { loadActivity, type DayActivity } from '@/lib/activity'
import { toLevel } from '@/lib/levels'
import { lastDates, parseLocalDate } from '@/lib/streak'
import { MinutesChart } from './MinutesChart'

export function WeekSummary() {
  const { userId, profile, profileLoaded } = useProfile()
  const [activity, setActivity] = useState<Map<string, DayActivity> | null>(null)
  const [failed, setFailed] = useState(false)
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiInsight, setAiInsight] = useState<{ analysis: string; tip: string } | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    loadActivity(userId, lastDates(7)[0])
      .then((next) => { if (active) setActivity(next) })
      .catch((error) => {
        console.error('[week]', error)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [userId])

  if (failed) return <p role="alert" className="text-center text-muted-foreground py-24">Не удалось загрузить неделю. Обнови страницу.</p>
  if (!activity || !profileLoaded) return <Spinner />

  const days = lastDates(7).map((date) => ({
    date,
    label: parseLocalDate(date).toLocaleDateString('ru-RU', { weekday: 'long' }),
    minutes: activity.get(date)?.minutes ?? 0,
    xp: activity.get(date)?.xp ?? 0,
  }))
  const best = days.reduce((a, b) => (b.minutes > a.minutes ? b : a))
  const data = {
    days,
    totalMinutes: days.reduce((sum, d) => sum + d.minutes, 0),
    totalXP: days.reduce((sum, d) => sum + d.xp, 0),
    activeDays: days.filter((d) => d.minutes > 0).length,
    bestDay: best.label,
  }
  const dailyGoal = profile?.daily_goal_minutes ?? 20
  const goalLeft = dailyGoal * 7 - data.totalMinutes

  async function getInsight() {
    const context = `minutes:${data.totalMinutes},xp:${data.totalXP},activeDays:${data.activeDays},bestDay:${data.bestDay}`
    setAiInsight(await generate<{ analysis: string; tip: string }>('weekly_analysis', context, toLevel(profile?.cefr_level)))
  }

  return (
    <div className="max-w-3xl mx-auto pb-8">
      <PageHero title="Итоги недели"
        subtitle={<>
          {parseLocalDate(data.days[0].date).toLocaleDateString('ru', { day: 'numeric', month: 'long' })} —{' '}
          {parseLocalDate(data.days[6].date).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}
        </>} />

      <div className="space-y-8">
        <dl className="grid grid-cols-3 gap-3">
          {[
            { label: 'минут', value: data.totalMinutes, look: 'bg-tint-blue text-on-blue' },
            { label: 'XP', value: data.totalXP, look: 'bg-tint-yellow text-on-yellow' },
            { label: 'дней с занятиями', value: data.activeDays, look: 'bg-tint-green text-on-green' },
          ].map((s) => (
            <div key={s.label} className={`flex flex-col-reverse justify-end rounded-3xl p-4 sm:p-5 ${s.look}`}>
              <dt className="mt-1.5 text-sm sm:text-base">{s.label}</dt>
              <dd className="text-3xl sm:text-[40px] leading-none font-bold text-foreground">{s.value}</dd>
            </div>
          ))}
        </dl>

        <MinutesChart days={data.days} />

        <section>
          <h2 className="text-xl">{data.totalMinutes > 0 ? `Лучший день недели: ${data.bestDay}` : 'На этой неделе занятий ещё не было'}</h2>
          <p className="text-muted-foreground mt-1">
            {goalLeft <= 0
              ? `Отличная неделя! Цель ${dailyGoal} мин в день выполнена.`
              : `До цели недели (${dailyGoal} мин в день) осталось ${goalLeft} мин.`}
          </p>
        </section>

        <AIInsight title="Анализ недели" hint="Zhan разберёт твою неделю и подскажет, что улучшить."
          loading={aiLoading} result={aiInsight && { text: aiInsight.analysis, tip: aiInsight.tip }}
          onRequest={() => void getInsight()} onReset={() => setAiInsight(null)} />
      </div>
    </div>
  )
}
