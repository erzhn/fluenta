'use client'

import { useState } from 'react'
import { Chip } from '@/components/ui/Chip'

interface Topic {
  label: string
  question: string
  before: string
  /** Пусто, если слово пропущено: тогда Zhan вставляет его галочкой. */
  wrong: string
  right: string
  after: string
  note: string
}

const TOPICS: Topic[] = [
  { label: 'Работа', question: 'What do you do at work?', before: 'I', wrong: '', right: 'am', after: 'responsible for the new project.', note: 'Не теряй глагол to be' },
  { label: 'Путешествия', question: 'Hi! Can I help you?', before: 'Where is the', wrong: 'near', right: 'nearest', after: 'station?', note: 'Самая близкая: нужна превосходная степень' },
  { label: 'Общение', question: 'What do you think of this song?', before: 'I', wrong: 'very', right: 'really', after: 'like this song.', note: 'Перед глаголом ставят really, а не very' },
]

/** Пример на главной: фраза ученика, которую Zhan правит ручкой. Тема меняет фразу. */
export function ZhanDemo() {
  const [topic, setTopic] = useState(TOPICS[0])
  return (
    <div className="grid lg:grid-cols-[330px_1fr] gap-x-12 gap-y-6 items-center">
      <div>
        <div role="group" aria-label="Тема диалога" className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <Chip key={t.label} tone="dark" active={t === topic} onClick={() => setTopic(t)}>{t.label}</Chip>
          ))}
        </div>
      </div>
      <div key={topic.label} aria-live="polite" className="anim-in">
        <p lang="en" className="text-lg text-muted-foreground mb-4">{topic.question}</p>
        <p lang="en" className="text-[28px] sm:text-[40px] xl:text-[46px] font-medium leading-[1.9] sm:leading-[1.75] tracking-[-0.035em]">
          {topic.before}{' '}
          <span className="relative inline-block">
            {topic.wrong
              ? <s className="text-struck decoration-pen decoration-[3px]">{topic.wrong}</s>
              : <svg viewBox="0 0 26 24" aria-hidden className="inline-block w-[.55em] translate-y-[.42em]"><path d="M3 21 13 4l9 17" fill="none" stroke="var(--pen)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            <span className="hand absolute left-1/2 bottom-[72%] -translate-x-1/2 -rotate-3 text-[1.1em] whitespace-nowrap">{topic.right}</span>
          </span>{' '}
          {topic.after}
        </p>
        <p className="hand text-[26px] sm:text-[30px] mt-1">{topic.note}</p>
      </div>
    </div>
  )
}
