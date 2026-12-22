'use client'

import { useState } from 'react'
import { AnswerOption, Feedback } from '@/components/ui/Answer'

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
      <div className="grid sm:grid-cols-2 gap-3">
        {exercise.options.map((option) => (
          <AnswerOption key={option} option={option} answer={exercise.answer} picked={picked} onPick={pick} />
        ))}
      </div>
      {picked !== undefined && (
        <Feedback correct={picked === exercise.answer} answer={exercise.answer} note={exercise.explanation} onNext={onNext} />
      )}
    </div>
  )
}
