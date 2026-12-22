'use client'

import { useState } from 'react'
import { Dices, Loader2, RotateCcw, Sparkles } from 'lucide-react'
import { ChoiceExercise, type Choice } from '@/components/ChoiceExercise'
import { GrammarExercise, type Exercise } from '@/components/GrammarExercise'
import { PageHero } from '@/components/ui/PageHero'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { awardXP, XP_REWARDS } from '@/lib/xp'

const GRAMMAR_TOPICS = [
  { id: 'present-simple',     label: 'Present Simple',     level: 'A1' },
  { id: 'present-continuous', label: 'Present Continuous', level: 'A1' },
  { id: 'past-simple',        label: 'Past Simple',        level: 'A2' },
  { id: 'present-perfect',    label: 'Present Perfect',    level: 'A2' },
  { id: 'conditionals-1',     label: 'First Conditional',  level: 'B1' },
  { id: 'conditionals-2',     label: 'Second Conditional', level: 'B1' },
  { id: 'passive-voice',      label: 'Passive Voice',      level: 'B1' },
  { id: 'reported-speech',    label: 'Reported Speech',    level: 'B2' },
  { id: 'conditionals-3',     label: 'Third Conditional',  level: 'B2' },
  { id: 'subjunctive',        label: 'Subjunctive Mood',   level: 'C1' },
  { id: 'inversion',          label: 'Inversion',          level: 'C1' },
]

const EXERCISE_TYPES = [
  { id: 'choice',           label: 'Выбери вариант' },
  { id: 'fill-in',          label: 'Вставь слово' },
  { id: 'transform',        label: 'Преобразуй' },
  { id: 'error-correction', label: 'Найди ошибку' },
] as const
type ExerciseType = (typeof EXERCISE_TYPES)[number]['id']

type Loaded = { id: number } & ({ kind: 'choice'; data: Choice } | { kind: 'text'; data: Exercise })

export function Practice() {
  const [topic, setTopic] = useState(GRAMMAR_TOPICS[0])
  const [type, setType] = useState<ExerciseType>('choice')
  const [exercise, setExercise] = useState<Loaded | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [score, setScore] = useState({ correct: 0, total: 0 })

  async function load() {
    setLoading(true)
    setError('')
    setExercise(null)
    try {
      setExercise(type === 'choice'
        ? { id: Date.now(), kind: 'choice', data: await postJSON<Choice>('/api/ai/generate', { type: 'grammar_exercise', context: topic.label, level: topic.level }) }
        : { id: Date.now(), kind: 'text', data: await postJSON<Exercise>('/api/ai/generate-grammar-exercise', { topic: topic.label, level: topic.level, exerciseType: type }) })
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  function handleAnswer(correct: boolean) {
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }))
    if (correct) void awardXP(XP_REWARDS.EXERCISE_CORRECT, 1)
  }

  const chip = (active: boolean) => `px-3 py-2 rounded-xl text-sm font-medium transition-colors border disabled:opacity-50 ${
    active ? 'bg-primary-solid border-primary-solid text-white' : 'bg-card border-border text-muted-foreground hover:text-foreground'
  }`

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-8">
      <PageHero title="Упражнения по грамматике" icon={Dices} accent="#6366f1" motif="grid"
        subtitle="Выбери тему и тип задания, AI составит упражнение и проверит ответ" />

      <div className="flex gap-2 flex-wrap">
        {GRAMMAR_TOPICS.map((t) => (
          <button key={t.id} onClick={() => { setTopic(t); setExercise(null); setError('') }} disabled={loading}
            aria-pressed={topic.id === t.id} className={chip(topic.id === t.id)}>
            {t.label} <span className="text-xs opacity-70">{t.level}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        {EXERCISE_TYPES.map((t) => (
          <button key={t.id} onClick={() => { setType(t.id); setExercise(null); setError('') }} disabled={loading}
            aria-pressed={type === t.id} className={chip(type === t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {score.total > 0 && <p className="text-muted-foreground text-sm">Правильно: {score.correct} из {score.total}</p>}

      {error && (
        <div role="alert" className="bg-destructive/10 rounded-2xl px-5 py-4 text-destructive text-sm">{error}</div>
      )}

      {!exercise && (
        <button onClick={() => void load()} disabled={loading}
          className="w-full py-4 rounded-2xl bg-primary-solid text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60 transition-opacity">
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : error ? <RotateCcw className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
          {loading ? 'Составляю упражнение...' : error ? 'Попробовать снова' : 'Начать упражнение'}
        </button>
      )}

      {exercise?.kind === 'choice' && (
        <ChoiceExercise key={exercise.id} exercise={exercise.data} onAnswer={handleAnswer} onNext={() => void load()} />
      )}
      {exercise?.kind === 'text' && (
        <GrammarExercise key={exercise.id} topic={topic.label} exercise={exercise.data} onAnswer={handleAnswer} onNext={() => void load()} />
      )}
    </div>
  )
}
