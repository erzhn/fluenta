'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { PageHero } from '@/components/ui/PageHero'
import { Spinner } from '@/components/ui/Spinner'
import { LoadError } from '@/components/ui/LoadError'
import { Chip, ChipRow, LevelTabs } from '@/components/ui/Chip'
import { Progress } from '@/components/ui/Progress'
import { LessonRow } from '@/components/lessons/LessonRow'
import { LessonPlayer } from '@/components/lessons/LessonPlayer'
import { Zhan } from '@/components/Zhan'
import { useProfile } from '@/components/ProfileProvider'
import { useDialog } from '@/hooks/useDialog'
import { useLessonProgress } from '@/hooks/useLessonProgress'
import { LESSONS, type Lesson } from '@/lib/lessons-data'
import { ALL_MODULE_LESSONS, MODULES } from '@/lib/modules-data'
import { isLessonUnlocked, isModuleLessonUnlocked, nextLesson } from '@/lib/lesson-progress'
import { toLevel, type Level } from '@/lib/levels'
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
  const { status, profile, profileLoaded, refresh } = useProfile()
  const { completed, loading, failed, retry, complete } = useLessonProgress()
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
  if (failed || (status === 'user' && !profile)) {
    return <LoadError title="Не удалось загрузить твой прогресс" onRetry={() => { void refresh(); retry() }} />
  }

  if (activeLesson) {
    return (
      <div className="max-w-3xl mx-auto">
        <LessonPlayer
          key={activeLesson.id}
          lesson={activeLesson}
          guest={isGuest}
          alreadyCompleted={Boolean(completed[activeLesson.id])}
          onBack={() => openUrl({ module: activeModule?.id })}
          onComplete={(score) => void complete(activeLesson, score)}
        />
      </div>
    )
  }

  const visible: Lesson[] = activeModule ? activeModule.lessons : LESSONS.filter((l) => l.level === activeLevel)
  const done = visible.filter((l) => completed[l.id]).length

  function unlocked(lesson: Lesson): boolean {
    if (activeModule) return isGuest || isModuleLessonUnlocked(activeModule.lessons, lesson.id, completed)
    return isGuest || isLessonUnlocked(LESSONS, lesson.id, completed, userLevel)
  }

  // Урок, который предлагаем открыть первым. На чужом уровне его нет.
  const suggested = activeModule || isGuest
    ? visible.find((l) => !completed[l.id] && unlocked(l))
    : nextLesson(LESSONS, completed, userLevel)
  const current = visible.find((l) => l.id === suggested?.id)

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <PageHero title="Уроки"
        subtitle={activeModule
          ? `${activeModule.title}: ${done} из ${visible.length}`
          : `${done} из ${visible.length} на уровне ${activeLevel}`} />

      <div className="space-y-3">
        <ChipRow label="Курс">
          {MODULE_TABS.map((tab) => (
            <Chip key={tab.label} tone="dark" active={(activeModule?.id ?? null) === tab.id} onClick={() => openUrl({ module: tab.id })}>
              {tab.label}
            </Chip>
          ))}
        </ChipRow>
        {!activeModule && <LevelTabs value={activeLevel} onChange={setPickedLevel} />}
      </div>

      {current && (
        <section aria-label="Текущий урок" className="bg-tint-blue rounded-2xl p-6 sm:p-7 mt-6">
          <h2 className="text-[28px] leading-tight !tracking-[-0.04em]">{current.title}</h2>
          <p className="text-on-blue mt-1">{current.duration}</p>
          <div className="flex items-center gap-3 mt-4">
            <Progress value={done / visible.length} label="Пройдено уроков" className="flex-1" />
            <span className="text-sm text-on-blue">{done} из {visible.length}</span>
          </div>
          <button onClick={() => openLesson(current)} className="btn-violet w-full mt-5">{done > 0 ? 'Продолжить' : 'Начать'}</button>
        </section>
      )}

      <div className="space-y-8 mt-8">
        {groupByBlock(visible).map(([blockNum, { name, lessons }]) => (
          <section key={blockNum}>
            <div className="flex items-baseline justify-between gap-4 mb-1">
              <h2 className="text-xl">Блок {blockNum}. {name}</h2>
              <span className="shrink-0 text-sm text-muted-foreground">
                {lessons.filter((l) => completed[l.id]).length} из {lessons.length}
              </span>
            </div>
            <ul>
              {lessons.map((lesson) => (
                <LessonRow key={lesson.id} lesson={lesson} unlocked={unlocked(lesson)}
                  completed={Boolean(completed[lesson.id])} onClick={() => openLesson(lesson)} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <AnimatePresence>
        {showDemoModal && <SignUpDialog onClose={() => setShowDemoModal(false)} />}
      </AnimatePresence>
    </div>
  )
}

function SignUpDialog({ onClose }: { onClose: () => void }) {
  const dialog = useDialog<HTMLDivElement>(onClose)
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
        ref={dialog} role="dialog" aria-modal="true" aria-labelledby="demo-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-popover rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center">
        <Zhan className="w-14 mx-auto mb-5" />
        <h2 id="demo-title" className="text-foreground font-bold text-xl mb-2">Зарегистрируйся бесплатно</h2>
        <p className="text-muted-foreground text-sm mb-6">
          Первый урок доступен без входа. С бесплатным аккаунтом откроется весь курс: {count(TOTAL_LESSONS, LESSONS_FORMS)}.
        </p>
        <div className="flex flex-col gap-3">
          <Link href="/auth/login" className="btn-violet w-full">Войти или зарегистрироваться</Link>
          <button onClick={onClose} className="py-2 text-muted-foreground hover:text-foreground text-sm transition-colors">
            Продолжить демо
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
