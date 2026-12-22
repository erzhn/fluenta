'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Flame, Zap, BookOpen, MessageSquare,
  Lock, Trophy, Calendar, ArrowRight, TrendingUp, Sparkles, Loader2,
  CheckCircle2, Check, Target, type LucideIcon,
} from 'lucide-react'
import { textTone } from '@/lib/utils'
import { PageHero } from '@/components/ui/PageHero'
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
import { LEVELS, LEVEL_COLORS, toLevel } from '@/lib/levels'
import { DAYS, plural, WORDS } from '@/lib/plural'
import { lastDates, parseLocalDate } from '@/lib/streak'

// ── Glassmorphism helper ───────────────────────────────────────────────────────
const glass = 'bg-card backdrop-blur-xl border border-border'

function relativeDate(iso: string): string {
  const day = localDate(new Date(iso))
  if (day === localDate()) return 'Сегодня'
  if (day === localDateOffset(-1)) return 'Вчера'
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

// ── Animation ──────────────────────────────────────────────────────────────────
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.45, delay: i * 0.07, ease: 'easeOut' as const },
  }),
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
  const maxMins = Math.max(...week.map((d) => d.minutes), 1)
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

  const achievements: { id: string; icon: LucideIcon; title: string; desc: string; unlocked: boolean; progress: number }[] = [
    {
      id: 'first_conv',
      icon: MessageSquare,
      title: 'Первый диалог',
      desc: 'Поговори с Zhan хотя бы раз',
      unlocked: stats.dialogs >= 1,
      progress: Math.min(100, stats.dialogs * 100),
    },
    {
      id: 'word_collector',
      icon: BookOpen,
      title: 'Коллекционер слов',
      desc: 'Добавь 10 слов в словарь',
      unlocked: stats.words >= 10,
      progress: Math.min(100, Math.round((stats.words / 10) * 100)),
    },
    {
      id: 'week_warrior',
      icon: Flame,
      title: 'Неделя подряд',
      desc: 'Стрик 7 дней',
      unlocked: streak >= 7,
      progress: Math.min(100, Math.round((streak / 7) * 100)),
    },
    {
      id: 'grammar_master',
      icon: CheckCircle2,
      title: 'Первые уроки',
      desc: 'Пройди 5 уроков',
      unlocked: lessonsCount >= 5,
      progress: Math.min(100, Math.round((lessonsCount / 5) * 100)),
    },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-7 pb-8">

      {/* ── 1. Header ──────────────────────────────────────────────────────── */}
      <motion.div custom={0} variants={fadeUp} initial="hidden" animate="visible">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <PageHero className="flex-1" title="Мой прогресс" icon={TrendingUp} accent="#10b981" motif="bars"
            subtitle="Отслеживай свой путь в изучении английского" />
          <div
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black shrink-0 self-start sm:self-auto"
            style={{ backgroundColor: `${LEVEL_COLORS[level]}20`, color: textTone(LEVEL_COLORS[level]), border: `1px solid ${LEVEL_COLORS[level]}40` }}
          >
            <TrendingUp className="w-4 h-4" />Уровень {level}
          </div>
        </div>
      </motion.div>

      {/* ── 2. Stats row ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { icon: Flame,          label: 'Стрик',        value: streak,     unit: plural(streak, DAYS), color: '#f97316', bg: '#f9731620' },
          { icon: Zap,            label: 'Всего XP',     value: xp,         unit: 'XP', color: '#a855f7', bg: '#a855f720' },
          { icon: BookOpen,       label: 'В словаре', value: stats.words, unit: plural(stats.words, WORDS), color: '#06b6d4', bg: '#06b6d420' },
          { icon: MessageSquare,  label: 'Диалогов',     value: stats.dialogs,  unit: plural(stats.dialogs, ['чат', 'чата', 'чатов']), color: '#10b981', bg: '#10b98120' },
        ].map((s, i) => (
          <motion.div key={s.label} custom={i + 1} variants={fadeUp} initial="hidden" animate="visible">
            <div className={`${glass} rounded-2xl p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: s.bg }}>
                  <s.icon style={{ color: s.color, width: 18, height: 18 }} />
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">{s.unit}</span>
              </div>
              <div className="text-3xl font-black text-foreground leading-none mb-1"><CountUp value={s.value} /></div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── 3. Курс и опыт ─────────────────────────────────────────────────── */}
      <motion.div custom={5} variants={fadeUp} initial="hidden" animate="visible">
        <div className={`${glass} rounded-2xl p-5 sm:p-6`}>
          <h2 className="text-foreground font-bold text-sm">Уроки по уровням</h2>
          <p className="text-muted-foreground text-xs mt-0.5 mb-5">
            Опыт: {xpLevel.name}, {xpLevel.current.toLocaleString('ru-RU')} из {xpLevel.next.toLocaleString('ru-RU')} XP
          </p>
          <div className="space-y-3">
            {course.map((c) => (
              <div key={c.level} className="flex items-center gap-3">
                <span className="w-8 text-sm font-black" style={{ color: textTone(LEVEL_COLORS[c.level]) }}>{c.level}</span>
                <div className="flex-1 h-2.5 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${(c.done / c.total) * 100}%`, backgroundColor: LEVEL_COLORS[c.level] }} />
                </div>
                <span className="w-16 text-right text-xs text-muted-foreground">{c.done} из {c.total}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── 4. Weekly activity chart ────────────────────────────────────────── */}
      <motion.div custom={6} variants={fadeUp} initial="hidden" animate="visible">
        <div className={`${glass} rounded-2xl p-5 sm:p-6`}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-foreground font-bold text-sm">Активность за неделю</h2>
              <p className="text-muted-foreground text-xs mt-0.5">Минуты занятий по дням</p>
            </div>
            <div className={`flex items-center gap-1.5 text-xs text-muted-foreground px-3 py-1.5 rounded-lg bg-muted`}>
              <Calendar className="w-3.5 h-3.5" />
              7 дней
            </div>
          </div>

          {/* Bar chart */}
          <div className="flex items-end gap-2 h-28">
            {week.map((day, i) => {
              const mins = day.minutes
              const barPct = (mins / maxMins) * 100
              const isToday = i === week.length - 1

              return (
                <div key={day.date} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group relative">
                  {/* Tooltip */}
                  {mins > 0 && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-card border border-border text-foreground text-[10px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      {mins} мин
                    </div>
                  )}
                  {/* Bar */}
                  <div className="w-full rounded-t-md relative overflow-hidden shrink" style={{ height: `${Math.max(barPct, 4)}%` }}>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.6, delay: 0.3 + i * 0.06, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-t-md origin-bottom"
                      style={{
                        background: mins > 0
                          ? (isToday ? 'linear-gradient(180deg, #818cf8, #6366f1)' : 'linear-gradient(180deg, #475569, #334155)')
                          : 'var(--border)',
                      }}
                    />
                  </div>
                  {/* Day label */}
                  <span
                    className={`text-[10px] font-medium ${isToday ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {parseLocalDate(day.date).toLocaleDateString('ru-RU', { weekday: 'short' })}
                  </span>
                </div>
              )
            })}
          </div>

          {weekMinutes === 0 && (
            <p className="text-center text-muted-foreground text-xs mt-3">
              Пока пусто. Позанимайся, и здесь появится график.
            </p>
          )}
        </div>
      </motion.div>

      {/* ── 4b. Прогноз ─────────────────────────────────────────────────────── */}
      <motion.div custom={6.3} variants={fadeUp} initial="hidden" animate="visible">
        <ProgressPrediction
          lessonsLeft={currentCourse.total - currentCourse.done}
          currentLevel={level}
          dailyAvgMinutes={Math.round(weekMinutes / week.length)}
        />
      </motion.div>

      {/* ── 4c. Календарь ───────────────────────────────────────────────────── */}
      <motion.div custom={6.5} variants={fadeUp} initial="hidden" animate="visible">
        <StreakCalendar activity={stats.activity} />
      </motion.div>

      {/* ── 5. Achievements ────────────────────────────────────────────────── */}
      <motion.div custom={7} variants={fadeUp} initial="hidden" animate="visible">
        <div className={`${glass} rounded-2xl p-5 sm:p-6`}>
          <div className="flex items-center gap-2 mb-5">
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-foreground font-bold text-sm">Достижения</h2>
            <span className="text-xs text-muted-foreground ml-auto">
              {achievements.filter((a) => a.unlocked).length}/{achievements.length} получено
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {achievements.map((ach, i) => (
              <motion.div
                key={ach.id}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className={`rounded-2xl p-4 border transition-all relative overflow-hidden ${
                  ach.unlocked
                    ? 'bg-gradient-to-r from-[#6366f1]/10 to-[#8b5cf6]/10 border-primary/30'
                    : 'bg-muted border-border'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${ach.unlocked ? 'bg-primary/15' : 'bg-muted'}`}>
                    {ach.unlocked ? <ach.icon className="w-5 h-5 text-primary" strokeWidth={1.75} /> : <Lock className="w-5 h-5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-bold leading-snug ${ach.unlocked ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {ach.title}
                    </p>
                    <p className="text-muted-foreground text-xs mt-0.5">{ach.desc}</p>
                  </div>
                  {ach.unlocked && (
                    <div className="w-6 h-6 rounded-full bg-[#10b981]/20 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
                    </div>
                  )}
                </div>

                {/* Progress bar */}
                {!ach.unlocked && (
                  <div>
                    <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${ach.progress}%` }}
                        transition={{ duration: 0.8, delay: 0.5 + i * 0.1 }}
                        className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6]"
                      />
                    </div>
                    <p className="text-muted-foreground text-[10px] mt-1">Выполнено на {ach.progress}%</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── 6. Recent activity ─────────────────────────────────────────────── */}
      <motion.div custom={8} variants={fadeUp} initial="hidden" animate="visible">
        <div className={`${glass} rounded-2xl overflow-hidden`}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-foreground font-bold text-sm">Недавние диалоги</h2>
            {stats.recent.length > 0 && (
              <Link href="/ai-tutor" className="text-xs text-primary hover:text-primary transition-colors font-medium flex items-center gap-1">
                Все <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          {stats.recent.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-3 text-center px-6">
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center"><MessageSquare className="w-5 h-5 text-muted-foreground" strokeWidth={1.75} /></div>
              <p className="text-foreground font-semibold text-sm">Пока нет диалогов</p>
              <p className="text-muted-foreground text-xs">Поговори с Zhan, и чат появится здесь.</p>
              <Link href="/ai-tutor" className="mt-1 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white text-sm font-bold hover:scale-[1.03] transition-transform shadow-lg shadow-indigo-500/20">
                  <MessageSquare className="w-4 h-4" />
                  Поговорить с Zhan
                </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {stats.recent.map((conv) => (
                <Link key={conv.id} href={`/ai-tutor?chat=${conv.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-secondary/70 transition-colors group">
                  <div className="w-9 h-9 rounded-xl bg-[#6366f120] flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground text-sm font-medium truncate">{conv.title || 'Диалог с Zhan'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-muted-foreground text-xs">{relativeDate(conv.updated_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold text-foreground flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary"/>AI анализ прогресса</p>
          {!insight&&<button onClick={getInsight} disabled={aiLoading}
            className="flex items-center gap-1.5 px-3 py-2 bg-primary/10 border border-primary/20 text-primary rounded-xl text-xs font-medium min-h-[36px] disabled:opacity-50">
            {aiLoading?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:<Sparkles className="w-3.5 h-3.5"/>}{aiLoading?'Анализирую...':'Анализировать'}
          </button>}
        </div>
        {insight?(
          <div className="space-y-3">
            <p className="text-sm text-foreground/80">{insight.insight}</p>
            <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
              <p className="text-xs font-medium text-primary mb-1 flex items-center gap-1.5"><Target className="w-3.5 h-3.5" strokeWidth={2} /> Следующий фокус:</p>
              <p className="text-xs text-foreground/80">{insight.focus}</p>
            </div>
            <button onClick={()=>setInsight(null)} className="text-xs text-muted-foreground hover:text-foreground">Обновить</button>
          </div>
        ):<p className="text-sm text-muted-foreground">Получи AI-анализ своего прогресса</p>}
      </motion.div>
    </div>
  );
}
