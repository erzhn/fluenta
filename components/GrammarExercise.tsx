'use client'
import { useState } from 'react'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { Lightbulb, BookText, Check, X, ChevronDown, ChevronRight } from 'lucide-react'

export interface Exercise {
  exercise: string
  instruction: string
  correctAnswer: string
  hint?: string
  explanation?: string
}

interface CheckResult {
  isCorrect: boolean
  feedback: string
  explanation?: string
  betterAnswer?: string
}

interface GrammarExerciseProps {
  topic: string
  exercise: Exercise
  onAnswer: (correct: boolean) => void
  onNext: () => void
}

export function GrammarExercise({ topic, exercise, onAnswer, onNext }: GrammarExerciseProps) {
  const [userAnswer, setUserAnswer] = useState('')
  const [result, setResult] = useState<CheckResult | null>(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const [showHint, setShowHint] = useState(false)

  async function handleCheck() {
    if (!userAnswer.trim() || checking) return
    setChecking(true)
    setError('')
    try {
      const data = await postJSON<CheckResult>('/api/ai/check-grammar-exercise', {
        topic,
        userAnswer: userAnswer.trim(),
        exercise: exercise.exercise,
        correctAnswer: exercise.correctAnswer,
      })
      setResult(data)
      onAnswer(data.isCorrect)
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setChecking(false)
    }
  }

  // Exercise text comes from the AI, so render it as React text (auto-escaped)
  // instead of injecting HTML.
  const exerciseParts = exercise.exercise.split(/___+/)
  const exerciseDisplay = exerciseParts.flatMap((part, i) =>
    i === exerciseParts.length - 1
      ? [part]
      : [
          part,
          <span
            key={i}
            className="inline-block min-w-[80px] border-b-2 border-primary text-center px-2 text-primary"
          >
            {result ? exercise.correctAnswer : ' '.repeat(6)}
          </span>,
        ]
  )

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <p className="text-muted-foreground text-sm mb-4">{exercise.instruction}</p>

      <div className="bg-muted rounded-xl p-4 mb-5">
        <p className="text-foreground text-lg leading-relaxed">{exerciseDisplay}</p>
      </div>

      {!result && (
        <>
          <input
            type="text"
            value={userAnswer}
            onChange={e => setUserAnswer(e.target.value)}
            autoFocus autoCapitalize="none" autoComplete="off" spellCheck={false}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void handleCheck() } }}
            aria-label="Твой ответ" placeholder="Твой ответ..."
            className="w-full bg-secondary border border-border rounded-xl px-4 py-3
              text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50 transition-colors mb-3"
          />

          {exercise.hint && (
            <button onClick={() => setShowHint(!showHint)}
              className="text-muted-foreground text-xs hover:text-muted-foreground transition-colors mb-3 inline-flex items-center gap-1">
              {showHint ? <><ChevronDown className="w-3.5 h-3.5" /> Скрыть подсказку</> : <><ChevronRight className="w-3.5 h-3.5" /> Показать подсказку</>}
            </button>
          )}
          {showHint && exercise.hint && (
            <p className="text-muted-foreground text-sm bg-muted rounded-lg px-3 py-2 mb-3 flex items-start gap-1.5">
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} /> {exercise.hint}
            </p>
          )}

          {error && <p role="alert" className="text-destructive text-sm mb-3">{error}</p>}

          <button onClick={handleCheck} disabled={!userAnswer.trim() || checking}
            className="btn-glow w-full py-3 bg-primary-solid hover:opacity-90 disabled:opacity-40
              text-white font-semibold rounded-xl transition-colors">
            {checking ? 'Проверяю...' : 'Проверить'}
          </button>
        </>
      )}

      {result && (
        <div className={`rounded-xl p-4 mb-4 border ${
          result.isCorrect ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'
        }`}>
          <p className={`font-semibold mb-1 inline-flex items-center gap-1.5 ${result.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {result.isCorrect ? <><Check className="w-4 h-4" strokeWidth={2.5} /> Правильно!</> : <><X className="w-4 h-4" strokeWidth={2.5} /> Неправильно</>}
          </p>
          <p className="text-muted-foreground text-sm">{result.feedback}</p>
          {(result.explanation || exercise.explanation) && (
            <p className="text-muted-foreground text-sm mt-2 flex items-start gap-1.5"><BookText className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} /> {result.explanation || exercise.explanation}</p>
          )}
          {result.betterAnswer && !result.isCorrect && (
            <p className="text-muted-foreground text-sm mt-2">
              Правильно: <span className="text-foreground font-medium">{result.betterAnswer}</span>
            </p>
          )}
        </div>
      )}

      {result && (
        <button onClick={onNext} autoFocus
          className="w-full py-3 bg-secondary hover:bg-secondary/70 text-foreground font-medium rounded-xl transition-colors border border-border">
          Следующее упражнение
        </button>
      )}
    </div>
  );
}
