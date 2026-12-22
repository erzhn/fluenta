'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, BookOpen, Check, Layers, PartyPopper, PenLine, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { Spinner } from '@/components/ui/Spinner'
import { toast } from '@/components/ui/Toast'
import { AddWordModal } from '@/components/vocabulary/AddWordModal'
import { ReviewSession } from '@/components/vocabulary/ReviewSession'
import { SwipeCard } from '@/components/vocabulary/SwipeCard'
import { WordCard } from '@/components/vocabulary/WordCard'
import { useProfile } from '@/components/ProfileProvider'
import { importLegacyWords } from '@/lib/legacy-words'
import { grade, LAST_BOX, studyQueue, type SRSState } from '@/lib/leitner'
import { count, WORDS } from '@/lib/plural'
import { addWords, listWords, removeWord, saveCardState, toCardState, wordKey } from '@/lib/user-words'
import { VOCABULARY, type VocabWord } from '@/lib/vocabulary-data'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import type { VocabWord as SavedWord } from '@/types'

const SESSION_SIZE = 20
const LESSON_SIZE = 8
const OWN_EXAMPLES_KEY = 'fluenta_vocab_own_examples'

const BOXES = [
  { label: 'Новые', color: '#ef4444' },
  { label: '1 день', color: '#f59e0b' },
  { label: '3 дня', color: '#3b82f6' },
  { label: 'Неделя', color: '#8b5cf6' },
  { label: '2 недели', color: '#06b6d4' },
  { label: 'Выучены', color: '#10b981' },
]

const LESSON_NAMES: Record<string, string> = {
  'a1-1-1': 'To Be',
  'a1-1-2': 'Знакомство',
  'a1-1-3': 'Числа',
  'a1-1-4': 'Дни недели',
  'a1-1-5': 'Цвета',
  'a1-2-6': 'Have got',
  'a1-2-7': 'Семья',
  'a1-2-8': 'Дом',
  'a1-2-9': 'Предлоги места',
  'a1-2-10': 'There is / There are',
  'a1-3-11': 'Present Simple',
  'a1-3-12': 'Наречия частоты',
  'a1-3-13': 'Время',
  'a1-3-14': 'Глаголы действия',
  'a1-3-15': 'Present Continuous',
  // B1 Thematic Vocabulary (English Vocabulary in Use)
  'b1-vocab-learning': 'B1 · Учёба и словарь',
  'b1-vocab-appearance': 'B1 · Внешность',
  'b1-vocab-character': 'B1 · Характер',
  'b1-vocab-feelings': 'B1 · Чувства и эмоции',
  'b1-vocab-family': 'B1 · Семья и отношения',
  'b1-vocab-home': 'B1 · Дом и жильё',
  'b1-vocab-weather': 'B1 · Погода',
  'b1-vocab-world': 'B1 · Физический мир',
  'b1-vocab-animals': 'B1 · Животные',
  'b1-vocab-body': 'B1 · Тело и движение',
}


const MODES = [
  { id: 'study', label: 'Учить' },
  { id: 'mywords', label: 'Мои слова' },
  { id: 'lessons', label: 'По темам' },
  { id: 'swipe', label: 'Карточки' },
  { id: 'stats', label: 'Прогресс' },
] as const
type Mode = (typeof MODES)[number]['id']

const CARD = 'bg-card border border-border rounded-2xl'
const PRIMARY = 'px-6 py-3 rounded-xl bg-primary-solid text-white text-sm font-semibold hover:opacity-90 transition-opacity'

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function VocabularyPage() {
  const { userId } = useProfile()
  const [words, setWords] = useState<SavedWord[] | null>(null)
  const [failed, setFailed] = useState(false)

  const reload = useCallback(async () => {
    try {
      setWords(await listWords())
    } catch (error) {
      console.error('[vocabulary]', error)
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    let active = true
    importLegacyWords()
      .catch((error) => console.error('[vocabulary] import', error))
      .then(listWords)
      .then((next) => { if (active) setWords(next) })
      .catch((error) => {
        console.error('[vocabulary]', error)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [userId])

  if (failed) return <p role="alert" className="text-center text-muted-foreground py-24">Не удалось загрузить словарь. Обнови страницу.</p>
  if (!words) return <Spinner />
  return <Vocabulary words={words} reload={reload} />
}

function Vocabulary({ words, reload }: { words: SavedWord[]; reload: () => Promise<void> }) {
  const [mode, setMode] = useState<Mode>('study')
  const [adding, setAdding] = useState(false)
  // Ответы этой сессии. Записи в базе догоняют их в фоне.
  const [answers, setAnswers] = useState<SRSState>({})

  const srs = useMemo<SRSState>(() => {
    const byWord = new Map(words.map((w) => [wordKey(w.word), w]))
    const saved: SRSState = {}
    for (const card of VOCABULARY) {
      const row = byWord.get(wordKey(card.word))
      if (row) saved[card.id] = toCardState(row)
    }
    return { ...saved, ...answers }
  }, [words, answers])

  function answer(card: VocabWord, correct: boolean) {
    const state = grade(srs[card.id], correct)
    setAnswers((prev) => ({ ...prev, [card.id]: state }))
    saveCardState({ word: card.word, translation: card.translation, context: card.example }, state).catch((error) => {
      console.error('[vocabulary]', error)
      toast('Ответ не сохранился. Проверь интернет.', 'error')
    })
  }

  function openMode(next: Mode) {
    if (next === 'mywords') void reload()
    setMode(next)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <PageHero title="Словарь" icon={Layers} accent="#10b981" motif="letters"
        subtitle={`${count(VOCABULARY.length, WORDS)} по темам и твои собственные`} />

      <div className="flex flex-wrap items-center gap-2">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => openMode(m.id)} aria-pressed={mode === m.id}
            className={`px-3 py-2 rounded-xl text-sm border transition-colors ${
              mode === m.id ? 'border-primary bg-primary/15 text-primary font-medium' : 'border-border text-muted-foreground hover:text-foreground'
            }`}>
            {m.label}
          </button>
        ))}
        <button onClick={() => setAdding(true)}
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-sm bg-primary-solid text-white hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" />Слово
        </button>
      </div>

      {mode === 'study' && <Study srs={srs} onAnswer={answer} />}
      {mode === 'mywords' && <MyWords words={words} reload={reload} onAdd={() => setAdding(true)} />}
      {mode === 'lessons' && <Topics srs={srs} onAnswer={answer} />}
      {mode === 'swipe' && <Swipe />}
      {mode === 'stats' && <Stats srs={srs} />}

      {adding && <AddWordModal onClose={() => setAdding(false)} onAdded={() => { setMode('mywords'); void reload() }} />}
    </div>
  )
}

interface CardsProps { srs: SRSState; onAnswer: (card: VocabWord, correct: boolean) => void }

/** Проход по набору карточек с ответами «Знаю» и «Не знаю». */
function Deck({ cards, srs, onAnswer, onFinish, onRestart }: CardsProps & {
  cards: VocabWord[]; onFinish?: () => void; onRestart: () => void
}) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const card = cards[index]

  function next(correct: boolean) {
    onAnswer(card, correct)
    if (index === cards.length - 1) onFinish?.()
    setFlipped(false)
    setIndex(index + 1)
  }

  if (!card) {
    return (
      <div className={`${CARD} text-center py-12 px-4`}>
        <PartyPopper className="w-10 h-10 mx-auto mb-4 text-primary" strokeWidth={1.5} />
        <h2 className="text-foreground font-bold text-xl mb-2">{cards.length ? 'Готово!' : 'На сегодня всё'}</h2>
        <p className="text-muted-foreground mb-6">
          {cards.length ? `Пройдено: ${count(cards.length, WORDS)}` : 'Слов на повторение нет. Возвращайся завтра.'}
        </p>
        {cards.length > 0 && <button onClick={onRestart} className={PRIMARY}>Ещё слова</button>}
      </div>
    )
  }

  const box = BOXES[srs[card.id]?.box ?? 0]
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(index / cards.length) * 100}%` }} />
        </div>
        <span className="text-muted-foreground text-sm">{index + 1} из {cards.length}</span>
      </div>

      <WordCard key={card.id} word={card} flipped={flipped} onFlip={() => setFlipped(!flipped)} />
      <p className="flex items-center justify-center gap-2 text-muted-foreground text-xs">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: box.color }} />{box.label}
      </p>

      {flipped && (
        <>
          <OwnExample key={card.id} cardId={card.id} />
          <div className="flex gap-3">
            <button onClick={() => next(false)}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 font-semibold hover:bg-red-500/20 transition-colors">
              <X className="w-5 h-5" />Не знаю
            </button>
            <button onClick={() => next(true)}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-500/20 transition-colors">
              <Check className="w-5 h-5" />Знаю
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function readOwnExamples(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(OWN_EXAMPLES_KEY) ?? '{}') } catch { return {} }
}

/** Собственное предложение со словом помогает запомнить его. Хранится в браузере. */
function OwnExample({ cardId }: { cardId: string }) {
  const [text, setText] = useState(() => readOwnExamples()[cardId] ?? '')
  return (
    <div className="relative">
      <PenLine className="absolute left-3 top-3 w-4 h-4 text-muted-foreground pointer-events-none" />
      <textarea aria-label="Своё предложение с этим словом" value={text} rows={2}
        onChange={(e) => {
          setText(e.target.value)
          localStorage.setItem(OWN_EXAMPLES_KEY, JSON.stringify({ ...readOwnExamples(), [cardId]: e.target.value }))
        }}
        placeholder="Составь своё предложение с этим словом"
        className="w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-none" />
    </div>
  )
}

function Study({ srs, onAnswer }: CardsProps) {
  const pick = () => studyQueue(shuffle(VOCABULARY), srs, SESSION_SIZE)
  const [session, setSession] = useState(() => ({ id: 0, cards: pick() }))
  return (
    <Deck key={session.id} cards={session.cards} srs={srs} onAnswer={onAnswer}
      onFinish={() => void awardXP(XP_REWARDS.FLASHCARD_SESSION)}
      onRestart={() => setSession((prev) => ({ id: prev.id + 1, cards: pick() }))} />
  )
}

function Topics(props: CardsProps) {
  const [topic, setTopic] = useState<string | null>(null)
  const [session, setSession] = useState<{ id: number; cards: VocabWord[] }>({ id: 0, cards: [] })

  function open(id: string) {
    const all = shuffle(VOCABULARY.filter((w) => w.lessonId === id))
    // Сначала те, что знаешь хуже
    const cards = all.sort((a, b) => (props.srs[a.id]?.box ?? 0) - (props.srs[b.id]?.box ?? 0)).slice(0, LESSON_SIZE)
    setSession((prev) => ({ id: prev.id + 1, cards }))
    setTopic(id)
  }

  if (topic) {
    return (
      <div className="space-y-4">
        <div>
          <button onClick={() => setTopic(null)} className="flex items-center gap-1 py-1 text-muted-foreground hover:text-foreground text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" />Все темы
          </button>
          <h2 className="text-foreground font-bold">{LESSON_NAMES[topic]}</h2>
        </div>
        <Deck key={session.id} cards={session.cards} {...props} onRestart={() => open(topic)} />
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {Object.entries(LESSON_NAMES).map(([id, name], i) => {
        const cards = VOCABULARY.filter((w) => w.lessonId === id)
        const learned = cards.filter((w) => (props.srs[w.id]?.box ?? 0) >= LAST_BOX).length
        return (
          <button key={id} onClick={() => open(id)}
            className={`${CARD} w-full flex items-center gap-3 px-4 py-3.5 hover:border-primary/40 transition-colors text-left`}>
            <span className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary text-sm font-bold">{i + 1}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-foreground font-medium text-sm">{name}</span>
              <span className="block text-muted-foreground text-xs">Выучено {learned} из {cards.length}</span>
            </span>
            <BookOpen className="w-4 h-4 text-muted-foreground" />
          </button>
        )
      })}
    </div>
  )
}

function Swipe() {
  const pick = () => shuffle(VOCABULARY).slice(0, SESSION_SIZE)
  const [cards, setCards] = useState(pick)
  const [index, setIndex] = useState(0)
  const [added, setAdded] = useState(0)
  const card = cards[index]

  function restart() { setCards(pick()); setIndex(0); setAdded(0) }

  function learn(word: VocabWord) {
    setIndex((i) => i + 1)
    addWords([{ word: word.word, translation: word.translation, context: word.example }])
      .then((n) => setAdded((total) => total + n))
      .catch((error) => {
        console.error('[vocabulary]', error)
        toast(`Не удалось добавить «${word.word}».`, 'error')
      })
  }

  if (!card) {
    return (
      <div className={`${CARD} text-center py-12 px-4`}>
        <PartyPopper className="w-10 h-10 mx-auto mb-4 text-primary" strokeWidth={1.5} />
        <h2 className="text-foreground font-bold text-xl mb-2">Все карточки разобраны</h2>
        <p className="text-muted-foreground mb-6">Добавлено в «Мои слова»: {added}</p>
        <button onClick={restart} className={PRIMARY}>Ещё карточки</button>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center text-sm text-muted-foreground">
        <span>Карточка {index + 1} из {cards.length}</span>
        <button onClick={restart} className="flex items-center gap-1.5 py-1 text-primary hover:underline">
          <RotateCcw className="w-3.5 h-3.5" />Другие слова
        </button>
      </div>
      <SwipeCard key={card.id} word={card} onKnow={() => setIndex(index + 1)} onLearn={() => learn(card)} />
    </div>
  )
}

function MyWords({ words, reload, onAdd }: { words: SavedWord[]; reload: () => Promise<void>; onAdd: () => void }) {
  const [now] = useState(() => new Date().toISOString())
  const [session, setSession] = useState<SavedWord[] | null>(null)
  const due = words.filter((w) => new Date(w.next_review).toISOString() <= now)

  async function remove(word: string) {
    try {
      await removeWord(word)
      await reload()
    } catch (error) {
      console.error('[vocabulary]', error)
      toast('Не удалось удалить слово.', 'error')
    }
  }

  if (session) {
    return (
      <ReviewSession words={session}
        onComplete={() => void awardXP(XP_REWARDS.FLASHCARD_SESSION)}
        onExit={() => { setSession(null); void reload() }} />
    )
  }

  if (words.length === 0) {
    return (
      <div className={`${CARD} text-center py-12 px-4`}>
        <Layers className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
        <h2 className="text-foreground font-bold mb-2">Пока нет слов</h2>
        <p className="text-muted-foreground text-sm mb-4">Добавляй их здесь, в чате с Zhan, в текстах, идиомах и историях.</p>
        <button onClick={onAdd} className={PRIMARY}>Добавить слово</button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className={`${CARD} flex flex-wrap items-center justify-between gap-3 px-4 py-3.5`}>
        <p className="text-foreground text-sm">
          {due.length ? `На повторение: ${count(due.length, WORDS)}` : 'Все слова повторены'}
        </p>
        {due.length > 0 && (
          <button onClick={() => setSession(shuffle(due).slice(0, SESSION_SIZE))} className={PRIMARY}>Повторить</button>
        )}
      </div>
      {words.map((w) => (
        <div key={w.id} className={`${CARD} flex items-start justify-between gap-3 px-4 py-3.5`}>
          <div className="min-w-0">
            <p className="text-foreground font-medium">{w.word}</p>
            <p className="text-muted-foreground text-sm">{w.translation}</p>
            {w.context && <p className="text-muted-foreground text-xs italic mt-0.5">«{w.context}»</p>}
          </div>
          <button onClick={() => void remove(w.word)} aria-label={`Удалить ${w.word}`}
            className="w-10 h-10 -mr-2 shrink-0 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

function Stats({ srs }: { srs: SRSState }) {
  const counts = BOXES.map((_, box) => VOCABULARY.filter((w) => (srs[w.id]?.box ?? 0) === box).length)
  const learned = counts[LAST_BOX]
  return (
    <div className="space-y-4">
      <div className={`${CARD} p-5`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-foreground font-semibold">Всего выучено</h2>
          <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {learned} <span className="text-muted-foreground text-base font-normal">из {VOCABULARY.length}</span>
          </span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-[#10b981]" style={{ width: `${(learned / VOCABULARY.length) * 100}%` }} />
        </div>
      </div>
      <div className={`${CARD} p-5`}>
        <h2 className="text-foreground font-semibold mb-1">Когда повторять</h2>
        <p className="text-muted-foreground text-xs mb-4">Верный ответ отодвигает следующее повторение, ошибка возвращает слово в начало.</p>
        <div className="space-y-2">
          {BOXES.map(({ label, color }, box) => (
            <div key={label} className="flex items-center gap-3">
              <span className="w-20 text-xs font-medium text-muted-foreground">{label}</span>
              <div className="flex-1 h-5 bg-secondary rounded-lg overflow-hidden">
                <div className="h-full rounded-lg" style={{ width: `${(counts[box] / VOCABULARY.length) * 100}%`, backgroundColor: color }} />
              </div>
              <span className="text-muted-foreground text-xs w-8 text-right">{counts[box]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
