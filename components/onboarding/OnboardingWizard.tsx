"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft, BookOpen, Briefcase, GraduationCap, Plane, type LucideIcon } from "lucide-react"
import { useDialog } from '@/hooks/useDialog'
import { useProfile } from "@/components/ProfileProvider"
import type { Goal as LearningGoal } from "@/lib/goals"
import type { Level as CEFR } from "@/lib/levels"

type Goal = Extract<LearningGoal, 'travel' | 'business' | 'exam' | 'general'>
type Level = 'A1-A2' | 'B1-B2' | 'C1'

const GOALS: { id: Goal; icon: LucideIcon; title: string; desc: string }[] = [
  { id: 'travel', icon: Plane, title: 'Путешествия', desc: 'Аэропорт, отели, рестораны и общение в поездках' },
  { id: 'business', icon: Briefcase, title: 'Бизнес', desc: 'Созвоны, письма, презентации и переговоры' },
  { id: 'exam', icon: GraduationCap, title: 'Экзамен', desc: 'IELTS, TOEFL и ЕГЭ' },
  { id: 'general', icon: BookOpen, title: 'Общее развитие', desc: 'Фильмы, книги, подкасты и свободная речь' },
]

const LEVELS = [
  { id: 'A1-A2' as Level, label: 'A1–A2', title: 'Начинающий', desc: 'Знаю базовые слова и фразы' },
  { id: 'B1-B2' as Level, label: 'B1–B2', title: 'Средний', desc: 'Могу поддержать разговор' },
  { id: 'C1' as Level, label: 'C1', title: 'Продвинутый', desc: 'Уверенно говорю и пишу' },
]

const RECOMMENDATIONS: Record<Goal, { title: string; description: string; modules: string[]; dailyGoal: number }> = {
  travel: {
    title: 'Туристический маршрут',
    description: 'Фокус на разговорных навыках, базовой лексике и ситуативных диалогах для путешествий.',
    modules: ['Словарь', 'Мини-истории', 'Аудирование', 'Произношение', 'AI-репетитор'],
    dailyGoal: 20,
  },
  business: {
    title: 'Бизнес трек',
    description: 'Деловая переписка, переговоры и профессиональная лексика для карьерного роста.',
    modules: ['Грамматика', 'Письмо', 'Словарь', 'Скорость чтения', 'AI-репетитор'],
    dailyGoal: 30,
  },
  exam: {
    title: 'Экзаменационный трек',
    description: 'Систематическая подготовка к международным экзаменам с упором на все четыре навыка.',
    modules: ['Грамматика', 'Скорость чтения', 'Аудирование', 'Письмо', 'Словообразование', 'Произношение'],
    dailyGoal: 45,
  },
  general: {
    title: 'Универсальный трек',
    description: 'Гармоничное развитие всех языковых навыков в комфортном темпе.',
    modules: ['AI-репетитор', 'Словарь', 'Грамматика', 'Аудирование', 'Мини-истории'],
    dailyGoal: 20,
  },
}

const LEVEL_MAP: Record<Level, CEFR> = {
  'A1-A2': 'A1',
  'B1-B2': 'B1',
  'C1': 'C1',
}

const TITLE = 'text-[32px] leading-tight'

const slideVariants = {
  enter: (dir: number) => ({ x: dir * 60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -60, opacity: 0 }),
}

export function OnboardingWizard() {
  const { save } = useProfile()
  const dialog = useDialog<HTMLDivElement>()
  const [failed, setFailed] = useState(false)
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState<Goal | null>(null)
  const [level, setLevel] = useState<Level | null>(null)
  const [saving, setSaving] = useState(false)
  const [dir, setDir] = useState(1)

  const goTo = (next: number) => { setDir(1); setStep(next) }
  const goBack = () => { setDir(-1); setStep(s => s - 1) }

  const complete = async () => {
    if (!goal || !level) return
    setSaving(true)
    // После сохранения onboarding_completed меняется в профиле, и layout убирает этот экран.
    const ok = await save({
      learning_goal: goal,
      cefr_level: LEVEL_MAP[level],
      daily_goal_minutes: RECOMMENDATIONS[goal].dailyGoal,
      onboarding_completed: true,
    })
    setFailed(!ok)
    setSaving(false)
  }

  const rec = goal ? RECOMMENDATIONS[goal] : null

  return (
    <div ref={dialog} role="dialog" aria-modal="true" aria-label="Настройка обучения" className="fixed inset-0 z-50 bg-background overflow-y-auto overflow-x-hidden flex px-5 py-6">
      <div className="w-full max-w-lg mx-auto sm:my-auto">
        <div role="progressbar" aria-label="Шаг" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1} className="grid grid-cols-3 gap-2 mb-6">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 rounded-full transition-colors ${i <= step ? 'bg-primary-solid' : 'bg-secondary'}`} />
          ))}
        </div>
        {step > 0 && (
          <button onClick={goBack} aria-label="Назад" className="-ml-2.5 mb-2 flex items-center justify-center rounded-xl hover:bg-card">
            <ArrowLeft className="w-6 h-6" />
          </button>
        )}

        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step} custom={dir} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }}>
            {step === 0 && (
              <>
                <h1 className={TITLE}>Зачем тебе английский?</h1>
                <div className="mt-6">
                  {GOALS.map((g) => (
                    <button key={g.id} onClick={() => { setGoal(g.id); goTo(1) }}
                      className="w-full border-t border-border py-5 flex items-center gap-5 text-left hover:text-primary transition-colors">
                      <g.icon className="w-7 h-7" />
                      <span>
                        <span className="block text-xl font-semibold">{g.title}</span>
                        <span className="block mt-0.5 text-muted-foreground">{g.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className={TITLE}>Какой у тебя уровень?</h1>
                <p className="text-muted-foreground mt-2">Подберём подходящие уроки. Уровень можно поменять в профиле.</p>
                <div className="mt-6">
                  {LEVELS.map((l) => (
                    <button key={l.id} onClick={() => { setLevel(l.id); goTo(2) }}
                      className="w-full border-t border-border py-5 flex items-center gap-4 text-left hover:text-primary transition-colors">
                      <span className="w-16 shrink-0 font-semibold text-primary">{l.label}</span>
                      <span>
                        <span className="block text-xl font-semibold">{l.title}</span>
                        <span className="block text-muted-foreground mt-0.5">{l.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 2 && rec && (
              <>
                <h1 className={TITLE}>{rec.title}</h1>
                <p className="text-muted-foreground mt-2">{rec.description}</p>
                <div className="border-t-2 border-foreground pt-5 mt-6">
                  <p className="text-[40px] leading-none font-bold"><span className="marked">{rec.dailyGoal} минут</span></p>
                  <p className="text-muted-foreground mt-3">в день, это можно изменить в профиле</p>
                </div>
                <h2 className="text-xl mt-6 mb-3">С чего начать</h2>
                <ul className="flex flex-wrap gap-2">
                  {rec.modules.map((m) => <li key={m} className="px-4 py-2.5 bg-card rounded-xl font-medium">{m}</li>)}
                </ul>
                {failed && (
                  <p role="alert" className="mt-5 rounded-2xl p-4 bg-tint-coral text-on-coral">
                    Не удалось сохранить. Проверь интернет и попробуй ещё раз.
                  </p>
                )}
                <button onClick={complete} disabled={saving} className="btn-violet w-full mt-7">
                  {saving ? 'Сохраняем...' : 'Начать обучение'}
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
