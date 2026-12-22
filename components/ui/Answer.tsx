import { Check, CircleCheck, CircleX, X } from 'lucide-react'
import { Zhan } from '@/components/Zhan'

/** Вариант ответа. Верный и ошибочный отличаются цветом и значком. */
export function AnswerOption({ option, answer, picked, onPick }: {
  option: string
  answer: string
  /** Что выбрал пользователь; undefined, пока ответа нет */
  picked: string | undefined
  onPick: (option: string) => void
}) {
  const right = picked !== undefined && option === answer
  const wrong = option === picked && !right
  const look = right ? 'bg-tint-green' : wrong ? 'bg-tint-coral'
    : picked === undefined ? 'bg-card hover:bg-secondary' : 'bg-card text-muted-foreground'
  return (
    <button type="button" disabled={picked !== undefined} onClick={() => onPick(option)}
      className={`w-full min-h-[56px] flex items-center justify-between gap-3 px-5 py-3 rounded-2xl text-left font-medium break-words transition-colors ${look}`}>
      <span className="min-w-0">{option}</span>
      {right && <Check className="w-5 h-5 text-success" strokeWidth={2.5} />}
      {wrong && <X className="w-5 h-5 text-destructive" strokeWidth={2.5} />}
    </button>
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
    <div className={`anim-up rounded-3xl p-5 ${correct ? 'bg-tint-green' : 'bg-tint-coral'}`}>
      <div role="status" className="flex items-center gap-3">
        {correct ? <CircleCheck className="w-6 h-6 text-success" /> : <CircleX className="w-6 h-6 text-destructive" />}
        <p className="flex-1 min-w-0 text-lg font-semibold break-words">
          {correct ? 'Правильно!' : <><span className="text-on-coral">Правильный ответ:</span> {answer}</>}
        </p>
        {correct && <Zhan className="w-11" />}
      </div>
      {note && <p className={`mt-2 ${correct ? 'text-on-green' : 'text-on-coral'}`}>{note}</p>}
      <button onClick={onNext} autoFocus className="btn-violet w-full mt-4">{nextLabel}</button>
    </div>
  )
}
