'use client'

import { useState } from 'react'
import { AnswerOptions, Feedback } from '@/components/ui/Answer'

export interface Choice { question: string; options: string[]; answer: string; explanation?: string }

export function ChoiceExercise({ exercise, onAnswer, onNext }: {
  exercise: Choice
  onAnswer: (correct: boolean) => void
  onNext: () => void
}) {
  const [picked, setPicked] = useState<string>()

  function pick(option: string) {
    setPicked(option)
    onAnswer(option === exercise.answer)
  }

  return (
    <div className="space-y-5">
      <p className="text-2xl font-semibold leading-snug">{exercise.question}</p>
      <AnswerOptions className="grid sm:grid-cols-2 gap-3" options={exercise.options} answer={exercise.answer} picked={picked} onPick={pick} />
      {picked !== undefined && (
        <Feedback correct={picked === exercise.answer} answer={exercise.answer} note={exercise.explanation} onNext={onNext} />
      )}
    </div>
  )
}
