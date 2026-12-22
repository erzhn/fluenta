'use client'

import { useState } from 'react'

export interface Choice { question: string; options: string[]; answer: string; explanation?: string }

export function ChoiceExercise({ exercise, onAnswer, onNext }: {
  exercise: Choice
  onAnswer: (correct: boolean) => void
  onNext: () => void
}) {
  const [picked, setPicked] = useState<string | null>(null)

  function pick(option: string) {
    setPicked(option)
    onAnswer(option === exercise.answer)
  }

  function style(option: string) {
    if (picked === null) return 'border-border text-foreground hover:border-primary/50'
    if (option === exercise.answer) return 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
    if (option === picked) return 'border-red-500 bg-red-500/10 text-red-600 dark:text-red-400'
    return 'border-border text-muted-foreground'
  }

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <p className="text-foreground text-lg leading-relaxed">{exercise.question}</p>
      <div className="grid sm:grid-cols-2 gap-2">
        {exercise.options.map((option) => (
          <button key={option} onClick={() => pick(option)} disabled={picked !== null}
            className={`px-4 py-3 rounded-xl border text-left transition-colors ${style(option)}`}>
            {option}
          </button>
        ))}
      </div>
      {picked !== null && (
        <>
          <p role="status" className="text-muted-foreground text-sm">
            <b className="text-foreground">{picked === exercise.answer ? 'Правильно.' : `Правильный ответ: ${exercise.answer}.`}</b> {exercise.explanation}
          </p>
          <button onClick={onNext} autoFocus className="w-full py-3 rounded-xl bg-primary-solid text-white font-semibold hover:opacity-90 transition-opacity">
            Следующее упражнение
          </button>
        </>
      )}
    </div>
  )
}
