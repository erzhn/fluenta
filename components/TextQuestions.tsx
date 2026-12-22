'use client'

export interface TextQuestion { question: string; options: string[]; answer: string }
export type TextAnswers = Record<number, string>

/** Вопросы к тексту: ответ проверяется сразу после нажатия. */
export function TextQuestions({ questions, answers, onAnswer }: {
  questions: TextQuestion[]
  answers: TextAnswers
  onAnswer: (index: number, option: string) => void
}) {
  function style(question: TextQuestion, option: string, picked?: string) {
    if (picked === undefined) return 'border-border bg-card text-foreground hover:border-primary/50'
    if (option === question.answer) return 'border-[#10b981] bg-[#10b981]/15 text-emerald-600 dark:text-emerald-400'
    if (option === picked) return 'border-[#ef4444] bg-[#ef4444]/15 text-red-600 dark:text-red-400'
    return 'border-border bg-muted text-muted-foreground'
  }

  return questions.map((question, i) => (
    <div key={i} role="group" aria-label={`Вопрос ${i + 1}`}>
      <p className="text-foreground text-sm mb-2 break-words">{i + 1}. {question.question}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {question.options.map((option) => (
          <button key={option} disabled={answers[i] !== undefined} onClick={() => onAnswer(i, option)}
            className={`text-left px-4 py-2.5 rounded-xl border text-sm transition-all break-words ${style(question, option, answers[i])}`}>
            {option}
          </button>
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
