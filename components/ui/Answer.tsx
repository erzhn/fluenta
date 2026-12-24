'use client'

import { useState } from 'react'
import { PenCheck } from '@/components/ui/Pen'
import { shuffleOptions } from '@/lib/answers'

/** Вариант ответа. Верный выделен маркером и галочкой, ошибочный зачёркнут. */
function AnswerOption({ option, answer, picked, onPick }: {
  option: string
  answer: string
  /** Что выбрал пользователь; undefined, пока ответа нет */
  picked: string | undefined
  onPick: (option: string) => void
}) {
  const right = picked !== undefined && option === answer
  const wrong = option === picked && !right
  const look = right ? 'bg-marker border-marker text-[#1C1633]'
    : wrong ? 'border-pen text-struck'
    : picked === undefined ? 'border-border hover:border-foreground' : 'border-border text-muted-foreground'
  return (
    <button type="button" disabled={picked !== undefined} onClick={() => onPick(option)}
      className={`w-full min-h-[58px] flex items-center justify-between gap-3 px-5 py-3 rounded-xl border-[1.5px] text-lg text-left font-medium break-words transition-colors ${look}`}>
      <span className={`min-w-0 ${wrong ? 'line-through decoration-pen decoration-2' : ''}`}>{option}</span>
      {/* На маркере нужен тёмно-красный в обеих темах. */}
      {right && <PenCheck className="w-6 text-[#D9360F]" />}
      <span className="sr-only">{right ? 'верный ответ' : wrong ? 'ошибка' : ''}</span>
    </button>
  )
}

/** Варианты в случайном порядке. Для нового вопроса или новой попытки нужен новый key. */
export function AnswerOptions({ options, answer, picked, onPick, className = 'space-y-3' }: {
  options: string[]
  answer: string
  picked: string | undefined
  onPick: (option: string) => void
  className?: string
}) {
  const [order] = useState(() => shuffleOptions(options))
  return (
    <div className={className}>
      {order.map((option) => <AnswerOption key={option} option={option} answer={answer} picked={picked} onPick={onPick} />)}
    </div>
  )
}

/** Итог ответа и кнопка дальше. */
export function Feedback({ correct, answer, note, nextLabel = 'Дальше', onNext }: {
  correct: boolean
  answer: string
  note?: string
  nextLabel?: string
  onNext: () => void
}) {
  return (
    <div className="anim-up border-t-2 border-foreground pt-4">
      <div role="status">
        {correct
          ? <p className="hand text-[34px]">Верно!</p>
          : <p className="text-muted-foreground">Правильный ответ: <span className="hand text-[30px] break-words">{answer}</span></p>}
        {note && <p className="mt-2">{note}</p>}
      </div>
      <button onClick={onNext} autoFocus className="btn-violet w-full mt-4">{nextLabel}</button>
    </div>
  )
}
