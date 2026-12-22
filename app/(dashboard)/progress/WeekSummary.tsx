'use client'
import { useEffect, useState } from 'react'
import { Sparkles, Loader2, Clock, Star, Flame, Target, BookOpen, Lightbulb, type LucideIcon } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/components/ProfileProvider'
import { loadActivity, type DayActivity } from '@/lib/activity'
import { toLevel } from '@/lib/levels'
import { lastDates, parseLocalDate } from '@/lib/streak'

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
    label: parseLocalDate(date).toLocaleDateString('ru-RU', { weekday: 'short' }),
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

  const maxMin = Math.max(...data.days.map(d => d.minutes), 1)

  return (
    <div className="max-w-3xl mx-auto pb-8">
      <PageHero title="Итоги недели" icon={Star} accent="#06b6d4" motif="bars"
        subtitle={<>
          {parseLocalDate(data.days[0].date).toLocaleDateString('ru', { day: 'numeric', month: 'long' })} —{' '}
          {parseLocalDate(data.days[6].date).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}
        </>} />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
        {([
          { label: 'Минут', value: data.totalMinutes, icon: Clock, color: '#818cf8' },
          { label: 'XP заработано', value: data.totalXP, icon: Star, color: '#f59e0b' },
          { label: 'Активных дней', value: data.activeDays, icon: Flame, color: '#ef4444' },
        ] as { label: string; value: number; icon: LucideIcon; color: string }[]).map(s => (
          <div key={s.label} className="bg-card border border-border rounded-2xl p-4 text-center">
            <s.icon className="w-6 h-6 mx-auto mb-1.5" strokeWidth={1.75} style={{ color: s.color }} />
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-muted-foreground text-xs mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <p className="text-foreground font-semibold mb-5">Активность по дням</p>
        <div className="flex items-end gap-3 h-32">
          {data.days.map(day => (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex items-end justify-center" style={{ height: '96px' }}>
                <div
                  className="w-full rounded-t-lg transition-all duration-700"
                  style={{
                    height: `${Math.max(4, (day.minutes / maxMin) * 96)}px`,
                    background: day.minutes > 0 ? '#6366f1' : 'var(--border)',
                  }}
                  title={`${day.minutes} мин · ${day.xp} XP`}
                />
              </div>
              <span className="text-muted-foreground text-xs">{day.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-[#6366f1]/10 to-[#8b5cf6]/10 border border-primary/20 rounded-2xl p-5">
        <p className="text-foreground font-semibold mb-2 flex items-center gap-1.5">
          {data.totalMinutes > 0
            ? <><Target className="w-4 h-4 text-primary" strokeWidth={2} /> Лучший день недели: {data.bestDay}</>
            : <><BookOpen className="w-4 h-4 text-primary" strokeWidth={1.75} /> Начни заниматься!</>}
        </p>
        <p className="text-muted-foreground text-sm">
          {goalLeft <= 0
            ? `Отличная неделя! Цель ${dailyGoal} мин в день выполнена.`
            : `До цели недели (${dailyGoal} мин в день) осталось ${goalLeft} мин.`}
        </p>
      </div>

      <div className="mt-4 bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary"/>AI анализ недели</p>
          {!aiInsight&&<button onClick={getInsight} disabled={aiLoading}
            className="flex items-center gap-1.5 px-3 py-2 bg-primary/10 border border-primary/20 text-primary rounded-xl text-xs font-medium min-h-[36px] disabled:opacity-50">
            {aiLoading?<Loader2 className="w-3 h-3 animate-spin"/>:<Sparkles className="w-3 h-3"/>}{aiLoading?'Анализирую...':'Получить анализ'}
          </button>}
        </div>
        {aiInsight?(
          <div className="space-y-2">
            <p className="text-sm text-foreground/80">{aiInsight.analysis}</p>
            <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
              <p className="text-xs text-foreground/80 flex items-start gap-1.5"><Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} /> {aiInsight.tip}</p>
            </div>
            <button onClick={()=>setAiInsight(null)} className="text-xs text-muted-foreground hover:text-foreground">Обновить</button>
          </div>
        ):<p className="text-sm text-muted-foreground">Получи персональный анализ своей недели от AI</p>}
      </div>
    </div>
  );
}
