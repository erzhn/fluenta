'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Lock, Zap } from 'lucide-react'
import { textTone } from '@/lib/utils'
import { PageHero } from '@/components/ui/PageHero'
import { Spinner } from '@/components/ui/Spinner'
import { LessonCard } from '@/components/lessons/LessonCard'
import { LessonPlayer } from '@/components/lessons/LessonPlayer'
import { useProfile } from '@/components/ProfileProvider'
import { useLessonProgress } from '@/hooks/useLessonProgress'
import { LESSONS, type Lesson } from '@/lib/lessons-data'
import { ALL_MODULE_LESSONS, MODULES } from '@/lib/modules-data'
import { isLessonUnlocked, isModuleLessonUnlocked, nextLesson } from '@/lib/lesson-progress'
import { LEVELS, LEVEL_COLORS, LEVEL_LABELS, toLevel, type Level } from '@/lib/levels'
import { count, LESSONS_FORMS } from '@/lib/plural'

const DEMO_LESSON_ID = LESSONS[0].id
const TOTAL_LESSONS = LESSONS.length + ALL_MODULE_LESSONS.length

const MODULE_TABS = [
  { id: null, label: 'Основной курс' },
  { id: 'business', label: 'Деловой' },
  { id: 'academic', label: 'Академический' },
  { id: 'speaking', label: 'Разговорный' },
  { id: 'grammar', label: 'Грамматика' },
] as const

function groupByBlock<T extends Lesson>(lessons: T[]) {
  const map = new Map<number, { name: string; lessons: T[] }>()
  for (const l of lessons) {
    const block = map.get(l.block)
    if (block) block.lessons.push(l)
    else map.set(l.block, { name: l.blockName, lessons: [l] })
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0])
}

export default function LessonsPage() {
  return <Suspense><Lessons /></Suspense>
}

function Lessons() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { status, profile, profileLoaded } = useProfile()
  const { completed, loading, complete } = useLessonProgress()
  const [pickedLevel, setPickedLevel] = useState<Level | null>(null)
  const [showDemoModal, setShowDemoModal] = useState(false)

  const isGuest = status === 'guest'
  const userLevel = toLevel(profile?.cefr_level)
  const activeLevel = pickedLevel ?? userLevel
  const activeModule = MODULES.find((m) => m.id === searchParams.get('module')) ?? null

  // Открытый урок хранится в адресе, поэтому работает кнопка «Назад» и ссылки из заметок.
  const openId = searchParams.get('open')
  const requested = [...LESSONS, ...ALL_MODULE_LESSONS].find((l) => l.id === openId) ?? null
  const activeLesson = isGuest && requested?.id !== DEMO_LESSON_ID ? null : requested

  function openUrl(params: { module?: string | null; open?: string }) {
    const query = new URLSearchParams()
    if (params.module) query.set('module', params.module)
    if (params.open) query.set('open', params.open)
    const text = query.toString()
    router.push(text ? `/lessons?${text}` : '/lessons')
  }

  function openLesson(lesson: Lesson) {
    if (isGuest && lesson.id !== DEMO_LESSON_ID) setShowDemoModal(true)
    else openUrl({ module: activeModule?.id, open: lesson.id })
  }

  if (loading || (status === 'user' && !profileLoaded)) return <Spinner />

  if (activeLesson) {
    return (
      <div className="max-w-3xl mx-auto">
        <LessonPlayer
          key={activeLesson.id}
          lesson={activeLesson}
          alreadyCompleted={Boolean(completed[activeLesson.id])}
          onBack={() => openUrl({ module: activeModule?.id })}
          onComplete={(score) => void complete(activeLesson, score)}
        />
      </div>
    )
  }

  const visible: Lesson[] = activeModule ? activeModule.lessons : LESSONS.filter((l) => l.level === activeLevel)
  const done = visible.filter((l) => completed[l.id]).length
  const current = nextLesson(LESSONS, completed, userLevel)

  function unlocked(lesson: Lesson): boolean {
    if (activeModule) return isGuest || isModuleLessonUnlocked(activeModule.lessons, lesson.id, completed)
    return isGuest || isLessonUnlocked(LESSONS, lesson.id, completed, userLevel)
  }

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <PageHero title="Уроки" icon={BookOpen} accent="#6366f1" motif="orbit"
        subtitle={activeModule
          ? `${activeModule.title} · ${done} из ${visible.length}`
          : `${done} из ${visible.length} на уровне ${activeLevel}`}
        action={profile && (
          <div className="flex items-center gap-2 bg-secondary border border-border rounded-xl px-3 py-2">
            <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="text-foreground font-bold text-sm">{profile.xp.toLocaleString('ru-RU')} XP</span>
          </div>
        )} />

      <div className="flex gap-2 flex-wrap mb-5">
        {MODULE_TABS.map((tab) => {
          const active = (activeModule?.id ?? null) === tab.id
          return (
            <button key={tab.label} onClick={() => openUrl({ module: tab.id })} aria-pressed={active}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                active
                  ? 'bg-primary/15 border-primary/60 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}>
              {tab.label}
            </button>
          )
        })}
      </div>

      {!activeModule && (
        <div className="flex gap-2 flex-wrap mb-8">
          {LEVELS.map((lv) => {
            const active = activeLevel === lv
            const color = LEVEL_COLORS[lv]
            return (
              <button key={lv} onClick={() => setPickedLevel(lv)} aria-pressed={active}
                className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${
                  active ? '' : 'border-border text-muted-foreground hover:text-foreground'
                }`}
                style={active ? { backgroundColor: `${color}20`, borderColor: color, color: textTone(color) } : undefined}>
                {lv}
                <span className="ml-1.5 text-[11px] font-normal opacity-80 hidden sm:inline">{LEVEL_LABELS[lv]}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className="space-y-8">
        {groupByBlock(visible).map(([blockNum, { name, lessons }]) => {
          const doneInBlock = lessons.filter((l) => completed[l.id]).length
          return (
            <section key={blockNum}>
              <div className="flex items-center gap-3 mb-3">
                <h2 className="text-sm">
                  <span className="text-foreground font-black">Блок {blockNum}</span>
                  <span className="text-muted-foreground"> — {name}</span>
                </h2>
                <div className="flex-1 h-px bg-border" />
                <div className="text-muted-foreground text-xs shrink-0">{doneInBlock} из {lessons.length}</div>
              </div>
              <div className="h-1 bg-border rounded-full mb-4 overflow-hidden">
                <div className="h-full rounded-full transition-all"
                  style={{
                    width: `${(doneInBlock / lessons.length) * 100}%`,
                    backgroundColor: activeModule ? '#6366f1' : LEVEL_COLORS[activeLevel],
                  }} />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {lessons.map((lesson) => (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    unlocked={unlocked(lesson)}
                    completed={Boolean(completed[lesson.id])}
                    current={!activeModule && !isGuest && lesson.id === current?.id}
                    onClick={() => openLesson(lesson)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>

      <AnimatePresence>
        {showDemoModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowDemoModal(false)}>
            <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
              role="dialog" aria-modal="true" aria-labelledby="demo-title"
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl">
              <Lock className="w-12 h-12 mx-auto mb-4 text-primary" strokeWidth={1.5} />
              <h2 id="demo-title" className="text-foreground font-bold text-xl mb-2">Зарегистрируйся бесплатно</h2>
              <p className="text-muted-foreground text-sm mb-6">
                Первый урок доступен без входа. С бесплатным аккаунтом откроется весь курс: {count(TOTAL_LESSONS, LESSONS_FORMS)}.
              </p>
              <div className="flex flex-col gap-3">
                <Link href="/auth/login"
                  className="block w-full py-3 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-semibold hover:opacity-90 transition-opacity">
                  Войти или зарегистрироваться
                </Link>
                <button onClick={() => setShowDemoModal(false)}
                  className="py-2 text-muted-foreground hover:text-foreground text-sm transition-colors">
                  Продолжить демо
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
