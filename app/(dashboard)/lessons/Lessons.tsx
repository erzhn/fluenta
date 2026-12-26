'use client'

import { useEffect, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { PageHero } from '@/components/ui/PageHero'
import { Spinner } from '@/components/ui/Spinner'
import { LoadError } from '@/components/ui/LoadError'
import { Chip, ChipRow, LevelTabs } from '@/components/ui/Chip'
import { Progress } from '@/components/ui/Progress'
import { LessonRow } from '@/components/lessons/LessonRow'
import { Zhan } from '@/components/Zhan'
import { useProfile } from '@/components/ProfileProvider'
import { useDialog } from '@/hooks/useDialog'
import { useLessonProgress } from '@/hooks/useLessonProgress'
import type { Lesson, LessonInfo } from '@/lib/lessons-data'
import { loadLesson } from '@/lib/load-lesson'
import { MODULES, type ModuleCourse } from '@/lib/modules'
import { isLessonUnlocked, isModuleLessonUnlocked, nextLesson } from '@/lib/lesson-progress'
import { toLevel, type Level } from '@/lib/levels'
import { count, LESSONS_FORMS } from '@/lib/plural'

const LessonPlayer = dynamic(() => import('@/components/lessons/LessonPlayer').then((m) => m.LessonPlayer), { loading: () => <Spinner /> })

function groupByBlock(lessons: LessonInfo[]) {
  const map = new Map<number, { name: string; lessons: LessonInfo[] }>()
  for (const l of lessons) {
    const block = map.get(l.block)
    if (block) block.lessons.push(l)
    else map.set(l.block, { name: l.blockName, lessons: [l] })
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0])
}

interface Lists { course: LessonInfo[]; modules: ModuleCourse[] }

export function Lessons(lists: Lists) {
  const searchParams = useSearchParams()
  return <LessonsScreen {...lists} moduleId={searchParams.get('module')} openId={searchParams.get('open')} />
}

export function LessonsScreen({ course, modules, moduleId, openId }: Lists & { moduleId: string | null; openId: string | null }) {
  const router = useRouter()
  const { status, profile, profileLoaded, refresh } = useProfile()
  const { completed, loading, failed, retry, complete } = useLessonProgress()
  const [pickedLevel, setPickedLevel] = useState<Level | null>(null)
  const [showDemoModal, setShowDemoModal] = useState(false)

  // Пока вход проверяется, показываем то же, что гостю. Вошедший этого не видит: см. lib/first-paint.ts.
  const isGuest = status !== 'user'
  const userLevel = toLevel(profile?.cefr_level)
  const activeLevel = pickedLevel ?? userLevel
  const activeModule = modules.find((m) => m.id === moduleId) ?? null
  const demoLesson = course[0]
  const allLessons = [...course, ...modules.flatMap((m) => m.lessons)]

  // Открытый урок хранится в адресе, поэтому работает кнопка «Назад» и ссылки из заметок.
  const requested = allLessons.find((l) => l.id === openId) ?? null
  const activeLesson = isGuest && requested?.id !== demoLesson.id ? null : requested

  function openUrl(params: { module?: string | null; open?: string }) {
    const query = new URLSearchParams()
    if (params.module) query.set('module', params.module)
    if (params.open) query.set('open', params.open)
    const text = query.toString()
    router.push(text ? `/lessons?${text}` : '/lessons')
  }

  function openLesson(lesson: LessonInfo) {
    if (isGuest && lesson.id !== demoLesson.id) setShowDemoModal(true)
    else openUrl({ module: activeModule?.id, open: lesson.id })
  }

  // Список гостя не ждёт: пройденный урок отметится, как только прочитается из браузера.
  if (isGuest ? loading && openId : loading || !profileLoaded) return <Spinner />
  if (failed || (!isGuest && !profile)) {
    return <LoadError title="Не удалось загрузить твой прогресс" onRetry={() => { void refresh(); retry() }} />
  }

  if (activeLesson) {
    return (
      <div className="max-w-3xl mx-auto">
        <LessonLoader key={activeLesson.id} id={activeLesson.id}>
          {(lesson) => (
            <LessonPlayer
              lesson={lesson}
              guest={isGuest}
              alreadyCompleted={Boolean(completed[lesson.id])}
              onBack={() => openUrl({ module: activeModule?.id })}
              onComplete={(score) => void complete(lesson, score)}
            />
          )}
        </LessonLoader>
      </div>
    )
  }

  const visible = activeModule ? activeModule.lessons : course.filter((l) => l.level === activeLevel)
  const done = visible.filter((l) => completed[l.id]).length

  function unlocked(lesson: LessonInfo): boolean {
    if (activeModule) return isGuest || isModuleLessonUnlocked(activeModule.lessons, lesson.id, completed)
    return isGuest || isLessonUnlocked(course, lesson.id, completed, userLevel)
  }

  // Урок, который предлагаем открыть первым. На чужом уровне его нет.
  const suggested = activeModule || isGuest
    ? visible.find((l) => !completed[l.id] && unlocked(l))
    : nextLesson(course, completed, userLevel)
  const current = visible.find((l) => l.id === suggested?.id)

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <PageHero title="Уроки"
        subtitle={activeModule
          ? `${MODULES.find((m) => m.id === activeModule.id)?.title}: ${done} из ${visible.length}`
          : `${done} из ${visible.length} на уровне ${activeLevel}`} />

      <div className="space-y-3">
        <ChipRow label="Курс">
          <Chip tone="dark" active={!activeModule} onClick={() => openUrl({})}>Основной курс</Chip>
          {MODULES.map((module) => (
            <Chip key={module.id} tone="dark" active={activeModule?.id === module.id} onClick={() => openUrl({ module: module.id })}>
              {module.tab}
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

      {showDemoModal && <SignUpDialog total={allLessons.length} onClose={() => setShowDemoModal(false)} />}
    </div>
  )
}

/** Загружает текст урока, когда его открыли. */
function LessonLoader({ id, children }: { id: string; children: (lesson: Lesson) => ReactNode }) {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadLesson(id)
      .then((next) => { if (active) setLesson(next) })
      .catch((error) => {
        console.error('[lesson]', error)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [id, attempt])

  if (failed) return <LoadError title="Не удалось загрузить урок" onRetry={() => { setFailed(false); setAttempt((n) => n + 1) }} />
  return lesson ? children(lesson) : <Spinner />
}

function SignUpDialog({ total, onClose }: { total: number; onClose: () => void }) {
  const dialog = useDialog<HTMLDivElement>(onClose)
  return (
    <div
      className="anim-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        ref={dialog} role="dialog" aria-modal="true" aria-labelledby="demo-title"
        onClick={(e) => e.stopPropagation()}
        className="anim-up bg-popover rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center">
        <Zhan className="w-14 mx-auto mb-5" />
        <h2 id="demo-title" className="text-foreground font-bold text-xl mb-2">Зарегистрируйся бесплатно</h2>
        <p className="text-muted-foreground text-sm mb-6">
          Первый урок доступен без входа. С бесплатным аккаунтом откроется весь курс: {count(total, LESSONS_FORMS)}.
        </p>
        <div className="flex flex-col gap-3">
          <Link href="/auth/login" className="btn-violet w-full">Войти или зарегистрироваться</Link>
          <button onClick={onClose} className="py-2 text-muted-foreground hover:text-foreground text-sm transition-colors">
            Продолжить демо
          </button>
        </div>
      </div>
    </div>
  )
}
