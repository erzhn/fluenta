'use client'

import { AnswerOption } from '@/components/ui/Answer'

export interface TextQuestion { question: string; options: string[]; answer: string }
export type TextAnswers = Record<number, string>

/** Вопросы к тексту: ответ проверяется сразу после нажатия. */
export function TextQuestions({ questions, answers, onAnswer }: {
  questions: TextQuestion[]
  answers: TextAnswers
  onAnswer: (index: number, option: string) => void
}) {
  return questions.map((question, i) => (
    <div key={i} role="group" aria-label={`Вопрос ${i + 1}`}>
      <p className="font-semibold mb-3 break-words">{i + 1}. {question.question}</p>
      <div className="grid gap-2">
        {question.options.map((option) => (
          <AnswerOption key={option} option={option} answer={question.answer} picked={answers[i]}
            onPick={(picked) => onAnswer(i, picked)} />
        ))}
      </div>
      {answers[i] !== undefined && (
        <p role="status" className="sr-only">
          {answers[i] === question.answer ? 'Правильно' : `Неправильно. Правильный ответ: ${question.answer}`}
        </p>
      )}
    </div>
  ))
}

/** Итог под вопросами. */
export function TextResult({ correct, total }: { correct: number; total: number }) {
  const all = correct === total
  return (
    <p role="status" className={`rounded-2xl p-4 text-center font-semibold ${all ? 'bg-tint-green text-success' : 'bg-tint-yellow text-warning'}`}>
      {all ? 'Все ответы правильные!' : `Правильно: ${correct} из ${total}`}
    </p>
  )
}
