'use client'

import { useState } from 'react'
import { Chip } from '@/components/ui/Chip'
import { Zhan } from '@/components/Zhan'

const TOPICS = [
  { label: 'Работа', question: 'What do you do at work?', answer: 'I responsible for the new project.', wrong: 'I responsible', right: "I'm responsible", note: 'Не теряй глагол to be.' },
  { label: 'Путешествия', question: 'Hi! Can I help you?', answer: 'Where is the near station?', wrong: 'the near station', right: 'the nearest station', note: 'Здесь нужна превосходная степень.' },
  { label: 'Общение', question: 'What do you think of this song?', answer: 'I very like this song.', wrong: 'I very like', right: 'I really like', note: 'Перед глаголом ставят really, а не very.' },
]

/** Пример диалога на главной: тема меняет реплики и исправление. */
export function ZhanDemo() {
  const [topic, setTopic] = useState(TOPICS[0])
  return (
    <div className="flex items-center gap-6">
      <div className="flex-1 min-w-0">
        <div role="group" aria-label="Тема диалога" className="flex flex-wrap gap-2 mb-4">
          {TOPICS.map((t) => (
            <Chip key={t.label} tone="dark" active={t === topic} onClick={() => setTopic(t)} className={t === topic ? '' : '!bg-background'}>{t.label}</Chip>
          ))}
        </div>
        <div key={topic.label} aria-live="polite" className="anim-in bg-background rounded-3xl p-5 sm:p-6 flex flex-col items-start gap-3 min-h-72">
          <p className="bg-card rounded-3xl rounded-bl-md px-5 py-3.5">{topic.question}</p>
          <p className="self-end bg-tint-blue rounded-3xl rounded-br-md px-5 py-3.5">{topic.answer}</p>
          <div className="self-end bg-tint-coral rounded-3xl rounded-tr-md px-5 py-3.5">
            <p className="font-semibold"><s className="font-normal text-on-coral">{topic.wrong}</s> <span className="text-success">{topic.right}</span></p>
            <p className="text-sm text-on-coral mt-1">{topic.note}</p>
          </div>
        </div>
      </div>
      <Zhan className="hidden xl:block w-20" />
    </div>
  )
}
