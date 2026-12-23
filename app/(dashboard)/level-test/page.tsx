'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { useProfile } from '@/components/ProfileProvider'
import { toast } from '@/components/ui/Toast'
import { LEVELS, type Level } from '@/lib/levels'
import { pickQuestions, QUESTIONS_PER_LEVEL, resultLevel, type TestQuestion } from '@/lib/level-test'
import { Check, RotateCcw, X } from 'lucide-react'
import { AnswerOption } from '@/components/ui/Answer'
import { Progress } from '@/components/ui/Progress'
import { Zhan } from '@/components/Zhan'

const LEVEL_DESCRIPTIONS: Record<Level, { label: string; desc: string }> = {
  A1: { label: 'A1 Начинающий', desc: 'Ты знаешь базовые слова и фразы. Самое время начать систематическое обучение!' },
  A2: { label: 'A2 Элементарный', desc: 'Ты понимаешь простые предложения и умеешь общаться на знакомые темы.' },
  B1: { label: 'B1 Средний', desc: 'Ты можешь справляться с большинством ситуаций во время путешествий и понимать тексты на знакомые темы.' },
  B2: { label: 'B2 Выше среднего', desc: 'Ты понимаешь сложные тексты и можешь бегло общаться с носителями языка.' },
  C1: { label: 'C1 Продвинутый', desc: 'Ты владеешь языком на высоком уровне и можешь использовать его эффективно в учёбе и работе.' },
}

type Screen = 'intro' | 'test' | 'result'

const NEXT_QUESTION_DELAY = 700

export default function LevelTestPage() {
  const { profile, save } = useProfile()
  const [screen, setScreen] = useState<Screen>('intro')
  const [questions, setQuestions] = useState<TestQuestion[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [current, setCurrent] = useState(0)
  const [saving, setSaving] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const question = questions[current]
  const level = resultLevel(questions, answers)
  const levelInfo = LEVEL_DESCRIPTIONS[level]

  function startTest() {
    setQuestions(pickQuestions())
    setCurrent(0)
    setSelected(null)
    setAnswers([])
    setScreen('test')
  }

  function handleSelect(opt: string) {
    if (selected !== null) return
    setSelected(opt)
    setAnswers(a => [...a, opt === question.a])
    timer.current = setTimeout(() => {
      if (current + 1 >= questions.length) {
        setScreen('result')
      } else {
        setCurrent(current + 1)
        setSelected(null)
      }
    }, NEXT_QUESTION_DELAY)
  }

  async function saveLevel() {
    setSaving(true)
    const ok = await save({ cefr_level: level })
    setSaving(false)
    toast(ok ? `Уровень ${level} сохранён в профиле` : 'Не удалось сохранить уровень. Попробуй ещё раз.', ok ? 'success' : 'error')
  }

  const finalScore = answers.filter(Boolean).length

  return (
    <div className="min-h-[70dvh] flex items-center justify-center p-4">
      <AnimatePresence mode="wait">
        {/* ── INTRO ── */}
        {screen === 'intro' && (
          <motion.div key="intro"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="max-w-md w-full bg-tint-blue text-on-blue rounded-[32px] p-6 sm:p-8 text-center">
            <Zhan className="w-16 mx-auto mb-5" />
            <h1 className="text-[32px] leading-tight text-foreground mb-2">Определи свой уровень</h1>
            <p>{QUESTIONS_PER_LEVEL * LEVELS.length} вопросов от A1 до C1, около 5 минут. Не угадывай, выбирай то, что знаешь.</p>
            <button onClick={startTest} className="btn-violet w-full mt-7">Начать тест</button>
          </motion.div>
        )}

        {/* ── TEST ── */}
        {screen === 'test' && (
          <motion.div key={`q-${current}`}
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="max-w-lg w-full">
            <Progress value={(current + 1) / questions.length} label="Прогресс теста" track="bg-card" />
            <p className="flex justify-between text-sm text-muted-foreground mt-2.5 mb-6">
              <span>Вопрос {current + 1} из {questions.length}</span><span>{question.lvl}</span>
            </p>
            <p className="text-2xl sm:text-[26px] font-bold leading-snug mb-6">{question.q}</p>
            <div className="space-y-3">
              {question.o.map((opt) => (
                <AnswerOption key={opt} option={opt} answer={question.a} picked={selected ?? undefined} onPick={handleSelect} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── RESULT ── */}
        {screen === 'result' && (
          <motion.div key="result"
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="max-w-md w-full text-center">
            <div className="bg-tint-green text-on-green rounded-[32px] p-6 sm:p-8 mb-5">
              <h1 className="text-xl">Твой уровень</h1>
              <p className="text-[64px] leading-none font-bold text-foreground my-3">{level}</p>
              <p className="text-foreground text-xl font-semibold">{levelInfo.label.slice(3)}</p>
              <p className="mt-1.5">{levelInfo.desc}</p>
              <Progress value={finalScore / questions.length} label="Правильных ответов" className="mt-5" />
              <p className="mt-2">{finalScore} из {questions.length} верно</p>
            </div>
            {/* Answer breakdown */}
            <div className="flex justify-center gap-1.5 mb-6 flex-wrap">
              {answers.map((correct, i) => (
                <div key={i} className={`w-6 h-6 rounded-full flex items-center justify-center ${correct ? 'bg-tint-green text-success' : 'bg-tint-coral text-destructive'}`}>
                  {correct ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <X className="w-3.5 h-3.5" strokeWidth={2.5} />}
                </div>
              ))}
            </div>
            {profile && (profile.cefr_level === level ? (
              <p className="text-sm text-muted-foreground mb-3">Этот уровень указан в твоём профиле.</p>
            ) : (
              <button onClick={saveLevel} disabled={saving}
                className="w-full mb-3 py-3.5 rounded-2xl bg-tint-blue text-primary font-semibold disabled:opacity-60">
                {saving ? 'Сохраняем...' : `Сменить уровень в профиле: ${profile.cefr_level} → ${level}`}
              </button>
            ))}
            <div className="flex gap-3">
              <button onClick={startTest}
                className="flex-1 px-3 py-3.5 whitespace-nowrap rounded-xl bg-card hover:bg-secondary font-semibold flex items-center justify-center gap-2 transition-colors">
                <RotateCcw className="w-4 h-4" /> Пройти снова
              </button>
              <Link href="/lessons" className="btn-violet flex-1">Учиться</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
