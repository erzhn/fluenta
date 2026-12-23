'use client'

import { WithLevel } from '@/components/WithLevel'
import type { Level } from '@/lib/levels'
import { useRef, useState } from 'react'
import { Bookmark, Check, RefreshCw, Sparkles, Square, Volume2, X } from 'lucide-react'
import { TextQuestions, TextResult } from '@/components/TextQuestions'
import { Chip, LevelTabs } from '@/components/ui/Chip'
import { PageHero } from '@/components/ui/PageHero'
import { speak, stopSpeaking } from '@/lib/speech'
import { nextText, type ReadingText } from '@/lib/reading-data'
import { toast } from '@/components/ui/Toast'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { awardOnce, XP_REWARDS } from '@/lib/xp'
import { useDialog } from '@/hooks/useDialog'
import { useSavedWords } from '@/hooks/useSavedWords'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { count, WORDS } from '@/lib/plural'

interface VocabItem {
  word: string
  translation: string
}

const READING_TOPICS = ['Технологии', 'Природа', 'Наука', 'История', 'Культура', 'Спорт', 'Путешествия', 'Здоровье', 'Бизнес', 'Искусство']

function renderText(text: string, vocabulary: Record<string, string>, onWordClick: (v: VocabItem) => void) {
  const words = Object.keys(vocabulary).sort((a, b) => b.length - a.length)
  const parts: Array<{ text: string; vocab?: VocabItem }> = []
  let remaining = text

  while (remaining.length > 0) {
    let found = false
    for (const w of words) {
      const idx = remaining.toLowerCase().indexOf(w.toLowerCase())
      if (idx === 0) {
        parts.push({ text: remaining.slice(0, w.length), vocab: { word: remaining.slice(0, w.length), translation: vocabulary[w] } })
        remaining = remaining.slice(w.length)
        found = true
        break
      } else if (idx > 0) {
        parts.push({ text: remaining.slice(0, idx) })
        parts.push({ text: remaining.slice(idx, idx + w.length), vocab: { word: remaining.slice(idx, idx + w.length), translation: vocabulary[w] } })
        remaining = remaining.slice(idx + w.length)
        found = true
        break
      }
    }
    if (!found) {
      parts.push({ text: remaining })
      remaining = ''
    }
  }

  return parts.map((p, i) =>
    p.vocab ? (
      <span key={i}
        role="button" tabIndex={0}
        onClick={() => onWordClick(p.vocab!)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onWordClick(p.vocab!) } }}
        className="bg-tint-yellow rounded-md px-0.5 cursor-pointer">
        {p.text}
      </span>
    ) : (
      <span key={i}>{p.text}</span>
    )
  )
}

export default function ReadingPage() {
  return <WithLevel>{(level) => <Reading startLevel={level} />}</WithLevel>
}

function Reading({ startLevel }: { startLevel: Level }) {
  const [activeLevel, setActiveLevel] = useState(startLevel)
  const [entry, setEntry] = useState<ReadingText>(() => nextText(startLevel))
  const [popup, setPopup] = useState<VocabItem | null>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const savedWords = useSavedWords()
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [speaking, setSpeaking] = useState(false)
  const [generatingAI, setGeneratingAI] = useState(false)
  const [selectedTopic, setSelectedTopic] = useState(READING_TOPICS[0])

  const scrollToText = () => topRef.current?.scrollIntoView({ block: 'start' })

  function selectLevel(level: Level) {
    stopSpeaking()
    setActiveLevel(level)
    setEntry(nextText(level))
    setPopup(null)
    setAnswers({})
    setSpeaking(false)
  }

  function openNext() {
    stopSpeaking()
    scrollToText()
    setEntry(nextText(activeLevel, entry.id))
    setPopup(null)
    setAnswers({})
    setSpeaking(false)
  }

  function handleAddToVocab(vocab: VocabItem) {
    void savedWords.toggle(vocab)
    setPopup(null)
  }

  async function handleListen() {
    if (speaking) { stopSpeaking(); setSpeaking(false); return }
    setSpeaking(true)
    await speak(entry.text, { rate: 0.95, onEnd: () => setSpeaking(false) })
  }

  async function generateAI() {
    scrollToText()
    setGeneratingAI(true)
    try {
      const data = await postJSON<Omit<ReadingText, 'id' | 'level'>>('/api/ai/generate-reading', { level: activeLevel, topic: selectedTopic })
      if (data.title && data.text) {
        stopSpeaking()
        const vocab: Record<string, string> = data.vocabulary ?? {}
        setEntry({
          id: `ai-${Date.now()}`,
          level: activeLevel,
          title: data.title,
          text: data.text,
          highlightWords: data.highlightWords ?? Object.keys(vocab),
          vocabulary: vocab,
          questions: data.questions ?? [],
        })
        setPopup(null)
        setAnswers({})
        setSpeaking(false)
      }
    } catch (error) {
      toast(apiErrorMessage(error), 'error')
    } finally {
      setGeneratingAI(false)
    }
  }

  const allAnswered = entry.questions.every((_, i) => answers[i] !== undefined)

  function answerQuestion(index: number, option: string) {
    const next = { ...answers, [index]: option }
    setAnswers(next)
    const right = entry.questions.filter((q, i) => next[i] === q.answer).length
    if (Object.keys(next).length === entry.questions.length && right * 2 >= entry.questions.length) {
      void awardOnce(`text:${entry.id}`, XP_REWARDS.FLASHCARD_SESSION)
    }
  }
  const savedInText = Object.keys(entry.vocabulary).filter(savedWords.has).length
  const correctCount = entry.questions.filter((q, i) => answers[i] === q.answer).length

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-8">
      <div ref={topRef}>
        <PageHero title="Чтение" subtitle="Нажми на выделенное слово, чтобы увидеть перевод" />
        <LevelTabs value={activeLevel} onChange={selectLevel} />
      </div>

      {generatingAI ? <SkeletonCard /> : (
        <article key={entry.id} className="anim-up">
          <div className="flex items-start justify-between gap-4 mb-3">
            <h2 className="text-[28px] leading-tight min-w-0 break-words">{entry.title}</h2>
            <button onClick={handleListen} aria-label={speaking ? 'Остановить' : 'Слушать текст'}
              className="shrink-0 flex items-center justify-center rounded-xl bg-card hover:bg-secondary">
              {speaking ? <Square className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-lg leading-[1.7] break-words [overflow-wrap:anywhere] whitespace-pre-line">
            {renderText(entry.text, entry.vocabulary, setPopup)}
          </p>

          {entry.questions.length > 0 && (
            <section className="mt-8 space-y-6">
              <h2 className="text-xl">Вопросы к тексту</h2>
              <TextQuestions questions={entry.questions} answers={answers} onAnswer={answerQuestion} />
              {allAnswered && <TextResult correct={correctCount} total={entry.questions.length} />}
              {allAnswered && savedInText > 0 && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Check className="w-5 h-5 text-success" />В словаре: {count(savedInText, WORDS)} из текста
                </p>
              )}
            </section>
          )}
        </article>
      )}

      <button onClick={openNext}
        className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-2xl bg-card hover:bg-secondary font-medium transition-colors">
        <RefreshCw className="w-5 h-5" />Новый текст
      </button>

      <section className="bg-card rounded-3xl p-5 sm:p-6 !mt-3">
        <h2 className="text-xl flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" />Создать текст с AI</h2>
        <div role="group" aria-label="Тема" className="flex flex-wrap gap-2 mt-4">
          {READING_TOPICS.map((t) => (
            <Chip key={t} active={selectedTopic === t} onClick={() => setSelectedTopic(t)} className={selectedTopic === t ? '' : '!bg-background'}>{t}</Chip>
          ))}
        </div>
        <button onClick={generateAI} disabled={generatingAI} className="btn-violet w-full mt-5">{generatingAI ? 'Создаём...' : 'Создать'}</button>
      </section>

      {popup && (
        <WordPopup key={popup.word} item={popup} saved={savedWords.has(popup.word)}
          onSave={() => handleAddToVocab(popup)} onClose={() => setPopup(null)} />
      )}
    </div>
  )
}

function WordPopup({ item, saved, onSave, onClose }: {
  item: VocabItem
  saved: boolean
  onSave: () => void
  onClose: () => void
}) {
  // Текст остаётся доступен, поэтому Tab из окна не запираем.
  const dialog = useDialog<HTMLDivElement>(onClose, false)
  return (
    <div ref={dialog} role="dialog" aria-label={`Перевод: ${item.word}`}
      className="fixed z-40 inset-x-4 bottom-24 md:bottom-8 md:left-auto md:right-8 md:w-96 bg-tint-yellow rounded-3xl p-5 shadow-xl shadow-black/15">
      <div className="flex items-start gap-3">
        <div role="status" className="flex-1 min-w-0 break-words">
          <p lang="en" className="text-xl font-semibold">{item.word}</p>
          <p className="text-on-yellow">{item.translation}</p>
        </div>
        <button onClick={onClose} aria-label="Закрыть перевод" className="-mt-2 -mr-2 flex items-center justify-center rounded-xl">
          <X className="w-5 h-5" />
        </button>
      </div>
      {saved ? (
        <p className="flex items-center gap-2 mt-3 font-medium text-on-yellow"><Check className="w-5 h-5" />Уже в словаре</p>
      ) : (
        <button onClick={onSave} className="w-full mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-background font-medium">
          <Bookmark className="w-4 h-4" />Сохранить слово
        </button>
      )}
    </div>
  )
}
