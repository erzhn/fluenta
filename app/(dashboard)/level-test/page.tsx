'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { useProfile } from '@/components/ProfileProvider'
import { toast } from '@/components/ui/Toast'
import { LEVELS, type Level } from '@/lib/levels'
import { pickQuestions, QUESTIONS_PER_LEVEL, resultLevel, type TestQuestion } from '@/lib/level-test'
import { ChevronRight, CheckCircle, XCircle, Trophy, RotateCcw, BarChart3, Check, X } from 'lucide-react'

const LEVEL_DESCRIPTIONS: Record<Level, { label: string; desc: string; color: string }> = {
  A1: { label: 'A1 Начинающий', desc: 'Ты знаешь базовые слова и фразы. Самое время начать систематическое обучение!', color: '#10b981' },
  A2: { label: 'A2 Элементарный', desc: 'Ты понимаешь простые предложения и умеешь общаться на знакомые темы.', color: '#3b82f6' },
  B1: { label: 'B1 Средний', desc: 'Ты можешь справляться с большинством ситуаций во время путешествий и понимать тексты на знакомые темы.', color: '#8b5cf6' },
  B2: { label: 'B2 Выше среднего', desc: 'Ты понимаешь сложные тексты и можешь бегло общаться с носителями языка.', color: '#f59e0b' },
  C1: { label: 'C1 Продвинутый', desc: 'Ты владеешь языком на высоком уровне и можешь использовать его эффективно в учёбе и работе.', color: '#ef4444' },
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
    <div className="min-h-full flex items-center justify-center p-4">
      <AnimatePresence mode="wait">
        {/* ── INTRO ── */}
        {screen === 'intro' && (
          <motion.div key="intro"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="max-w-md w-full text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] flex items-center justify-center mx-auto mb-6 text-white shadow-2xl shadow-[#6366f1]/30">
              <BarChart3 className="w-9 h-9" strokeWidth={1.75} />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-3">Определи свой уровень</h1>
            <p className="text-muted-foreground mb-2">20 вопросов, около 5 минут</p>
            <p className="text-muted-foreground text-sm mb-8">Каждый раз выбираются случайные вопросы от A1 до C1. Не угадывай — выбирай то, что знаешь.</p>
            <div className="grid grid-cols-5 gap-2 mb-8">
              {LEVELS.map((l) => (
                <div key={l} className="bg-card border border-border rounded-xl p-3 text-center">
                  <div className="text-xs font-bold text-foreground">{l}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{QUESTIONS_PER_LEVEL} вопроса</div>
                </div>
              ))}
            </div>
            <button onClick={startTest}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-bold text-lg hover:opacity-90 transition-opacity shadow-lg shadow-[#6366f1]/30">
              Начать тест →
            </button>
          </motion.div>
        )}

        {/* ── TEST ── */}
        {screen === 'test' && (
          <motion.div key={`q-${current}`}
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="max-w-lg w-full">
            {/* Progress */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground text-sm">Вопрос {current + 1} из {questions.length}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-lg"
                  style={{ backgroundColor: `${LEVEL_DESCRIPTIONS[question.lvl].color}20`, color: LEVEL_DESCRIPTIONS[question.lvl].color }}>
                  {question.lvl}
                </span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div className="h-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] rounded-full"
                  initial={{ width: `${(current / questions.length) * 100}%` }}
                  animate={{ width: `${((current + 1) / questions.length) * 100}%` }}
                  transition={{ duration: 0.4 }} />
              </div>
            </div>

            {/* Question */}
            <div className="bg-card border border-border rounded-2xl p-6 mb-4">
              <p className="text-foreground text-xl font-semibold leading-relaxed">{question.q}</p>
            </div>

            {/* Options */}
            <div className="space-y-3">
              {question.o.map((opt) => {
                let cls = 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5'
                if (selected !== null) {
                  if (opt === question.a) cls = 'border-[#10b981] bg-[#10b981]/15 text-emerald-600 dark:text-emerald-400'
                  else if (opt === selected) cls = 'border-[#ef4444] bg-[#ef4444]/15 text-red-600 dark:text-red-400'
                  else cls = 'border-border bg-muted text-muted-foreground'
                }
                return (
                  <motion.button key={opt} whileTap={selected === null ? { scale: 0.98 } : {}}
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-5 py-3.5 rounded-xl border-2 font-medium transition-all flex items-center justify-between ${cls}`}>
                    <span>{opt}</span>
                    {selected !== null && opt === question.a && <CheckCircle className="w-4 h-4" />}
                    {selected !== null && opt === selected && opt !== question.a && <XCircle className="w-4 h-4" />}
                  </motion.button>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* ── RESULT ── */}
        {screen === 'result' && (
          <motion.div key="result"
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="max-w-md w-full text-center">
            <Trophy className="w-12 h-12 mx-auto mb-4" style={{ color: levelInfo.color }} />
            <h1 className="text-2xl font-bold text-foreground mb-2">Твой уровень</h1>
            <div className="inline-block px-8 py-4 rounded-2xl text-3xl font-extrabold mb-4 shadow-2xl"
              style={{ backgroundColor: `${levelInfo.color}20`, color: levelInfo.color, border: `2px solid ${levelInfo.color}40` }}>
              {level}
            </div>
            <p className="text-foreground font-semibold text-lg mb-1">{levelInfo.label}</p>
            <p className="text-muted-foreground text-sm mb-4">{levelInfo.desc}</p>
            <div className="bg-card border border-border rounded-2xl px-6 py-4 mb-6">
              <p className="text-muted-foreground text-sm mb-1">Правильных ответов</p>
              <p className="text-foreground text-2xl font-bold">{finalScore} <span className="text-muted-foreground text-lg font-normal">из {questions.length}</span></p>
              <div className="h-2 bg-secondary rounded-full mt-3 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${(finalScore / questions.length) * 100}%`, backgroundColor: levelInfo.color }} />
              </div>
            </div>
            {/* Answer breakdown */}
            <div className="flex justify-center gap-1.5 mb-6 flex-wrap">
              {answers.map((correct, i) => (
                <div key={i} className={`w-6 h-6 rounded-full flex items-center justify-center ${correct ? 'bg-[#10b981]/20 text-emerald-600 dark:text-emerald-400' : 'bg-[#ef4444]/20 text-red-600 dark:text-red-400'}`}>
                  {correct ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <X className="w-3.5 h-3.5" strokeWidth={2.5} />}
                </div>
              ))}
            </div>
            {profile && (profile.cefr_level === level ? (
              <p className="text-sm text-muted-foreground mb-3">Этот уровень указан в твоём профиле.</p>
            ) : (
              <button onClick={saveLevel} disabled={saving}
                className="w-full mb-3 py-3.5 rounded-2xl border border-primary/50 bg-primary/10 text-primary font-semibold disabled:opacity-60">
                {saving ? 'Сохраняем...' : `Сменить уровень в профиле: ${profile.cefr_level} → ${level}`}
              </button>
            ))}
            <div className="flex gap-3">
              <button onClick={startTest}
                className="flex-1 py-3.5 rounded-2xl border border-border bg-card text-muted-foreground hover:text-foreground font-semibold flex items-center justify-center gap-2 transition-colors">
                <RotateCcw className="w-4 h-4" /> Пройти снова
              </button>
              <Link href="/lessons" className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-bold hover:opacity-90 transition-opacity shadow-lg shadow-[#6366f1]/30 flex items-center justify-center gap-2">
                  Учиться <ChevronRight className="w-5 h-5" />
                </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
