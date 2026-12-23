'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Plus, RotateCcw, Trash2, Volume2 } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { Chip, ChipRow } from '@/components/ui/Chip'
import { Progress } from '@/components/ui/Progress'
import { Zhan } from '@/components/Zhan'
import { speak } from '@/lib/speech'
import { Spinner } from '@/components/ui/Spinner'
import { toast } from '@/components/ui/Toast'
import { AddWordModal } from '@/components/vocabulary/AddWordModal'
import { ReviewSession } from '@/components/vocabulary/ReviewSession'
import { SwipeCard } from '@/components/vocabulary/SwipeCard'
import { WordCard } from '@/components/vocabulary/WordCard'
import { useProfile } from '@/components/ProfileProvider'
import { importLegacyWords } from '@/lib/legacy-words'
import { grade, LAST_BOX, studyQueue, type SRSState } from '@/lib/leitner'
import { count, DAYS, plural, WORDS } from '@/lib/plural'
import { addWords, listWords, removeWord, restoreWord, saveCardState, toCardState, wordKey } from '@/lib/user-words'
import { VOCABULARY, type VocabWord } from '@/lib/vocabulary-data'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import type { VocabWord as SavedWord } from '@/types'

const SESSION_SIZE = 20
const LESSON_SIZE = 8
const OWN_EXAMPLES_KEY = 'fluenta_vocab_own_examples'

const BOXES = ['Новые', '1 день', '3 дня', 'Неделя', '2 недели', 'Выучены']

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

const DONE = 'bg-tint-blue text-on-blue rounded-2xl text-center p-8'
const GRADE = 'flex-1 flex items-center justify-center gap-2 rounded-2xl bg-card hover:bg-secondary font-medium min-h-14 transition-colors'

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
      <PageHero title="Словарь"
        subtitle={`${count(VOCABULARY.length, WORDS)} по темам и твои собственные`} />

      <ChipRow label="Режим">
        {MODES.map((m) => <Chip key={m.id} tone="dark" active={mode === m.id} onClick={() => openMode(m.id)}>{m.label}</Chip>)}
      </ChipRow>

      {mode === 'study' && <Study srs={srs} onAnswer={answer} />}
      {mode === 'mywords' && <MyWords words={words} reload={reload} />}
      {mode === 'lessons' && <Topics srs={srs} onAnswer={answer} />}
      {mode === 'swipe' && <Swipe />}
      {mode === 'stats' && <Stats srs={srs} />}

      <button onClick={() => setAdding(true)}
        className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-2xl bg-card hover:bg-secondary font-medium transition-colors">
        <Plus className="w-5 h-5" />Добавить слово
      </button>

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
      <div className={DONE}>
        <Zhan className="w-14 mx-auto mb-5" />
        <h2 className="text-foreground text-2xl mb-1.5">{cards.length ? 'Готово!' : 'На сегодня всё'}</h2>
        <p>{cards.length ? `Пройдено: ${count(cards.length, WORDS)}` : 'Слов на повторение нет. Возвращайся завтра.'}</p>
        {cards.length > 0 && <button onClick={onRestart} className="btn-violet mt-6">Ещё слова</button>}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Progress value={index / cards.length} label="Пройдено карточек" track="bg-card" />
      <p className="flex justify-between text-sm text-muted-foreground">
        <span>{index + 1} из {cards.length}</span><span>{BOXES[srs[card.id]?.box ?? 0]}</span>
      </p>

      <WordCard key={card.id} word={card} flipped={flipped} onFlip={() => setFlipped(!flipped)} />

      {flipped ? (
        <>
          <div className="flex gap-3">
            <button onClick={() => next(false)} className={GRADE}><RotateCcw className="w-5 h-5" />Не знаю</button>
            <button onClick={() => next(true)} className={GRADE}><Check className="w-5 h-5" />Знаю</button>
          </div>
          <OwnExample key={card.id} cardId={card.id} />
        </>
      ) : (
        <button onClick={() => setFlipped(true)} className="btn-violet w-full">Показать перевод</button>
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
    <textarea aria-label="Своё предложение с этим словом" value={text} rows={2}
      onChange={(e) => {
        setText(e.target.value)
        localStorage.setItem(OWN_EXAMPLES_KEY, JSON.stringify({ ...readOwnExamples(), [cardId]: e.target.value }))
      }}
      placeholder="Составь своё предложение с этим словом"
      className="w-full bg-card rounded-2xl px-4 py-3 text-base placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary resize-none" />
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
          <h2 className="text-2xl">{LESSON_NAMES[topic]}</h2>
        </div>
        <Deck key={session.id} cards={session.cards} {...props} onRestart={() => open(topic)} />
      </div>
    )
  }

  return (
    <ul>
      {Object.entries(LESSON_NAMES).map(([id, name]) => {
        const cards = VOCABULARY.filter((w) => w.lessonId === id)
        const learned = cards.filter((w) => (props.srs[w.id]?.box ?? 0) >= LAST_BOX).length
        return (
          <li key={id} className="border-t border-border first:border-t-0">
            <button onClick={() => open(id)} className="w-full flex items-center gap-4 py-3.5 text-left hover:text-primary">
              <span className="flex-1 min-w-0">
                <span className="block font-semibold">{name}</span>
                <span className="block text-sm text-muted-foreground mt-0.5">Выучено {learned} из {cards.length}</span>
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </li>
        )
      })}
    </ul>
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
      <div className={DONE}>
        <Zhan className="w-14 mx-auto mb-5" />
        <h2 className="text-foreground text-2xl mb-1.5">Все карточки разобраны</h2>
        <p>Добавлено в «Мои слова»: {added}</p>
        <button onClick={restart} className="btn-violet mt-6">Ещё карточки</button>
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

function dueLabel(nextReview: string, now: string): string {
  const days = Math.ceil((Date.parse(nextReview) - Date.parse(now)) / 86_400_000)
  return days <= 0 ? 'сегодня' : `через ${count(days, DAYS)}`
}

function MyWords({ words, reload }: { words: SavedWord[]; reload: () => Promise<void> }) {
  const [now] = useState(() => new Date().toISOString())
  const [session, setSession] = useState<SavedWord[] | null>(null)
  const due = words.filter((w) => new Date(w.next_review).toISOString() <= now)

  async function restore(word: SavedWord) {
    try {
      await restoreWord(word)
      await reload()
    } catch (error) {
      console.error('[vocabulary]', error)
      toast('Не удалось вернуть слово.', 'error')
    }
  }

  async function remove(word: SavedWord) {
    try {
      await removeWord(word.word)
      await reload()
      toast(`Слово «${word.word}» удалено`, 'info', { label: 'Вернуть', onClick: () => void restore(word) })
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
      <div className="py-6">
        <h2 className="text-xl mb-1.5">Пока нет слов</h2>
        <p className="text-muted-foreground">Добавляй их здесь, в чате с Zhan, в текстах, идиомах и историях.</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {due.length > 0 ? (
        <section className="bg-tint-blue text-on-blue rounded-2xl p-6 sm:p-7">
          <p className="text-[52px] leading-none font-bold text-foreground"><span className="marked">{due.length}</span></p>
          <p className="text-xl font-semibold mt-1.5">{plural(due.length, WORDS)} на сегодня</p>
          <button onClick={() => setSession(shuffle(due).slice(0, SESSION_SIZE))} className="btn-violet w-full mt-5">Повторить</button>
        </section>
      ) : (
        <p className="hand text-[30px]">Все слова повторены</p>
      )}
      <ul>
        {words.map((w) => (
          <li key={w.id} className="flex items-center gap-1 border-t border-border first:border-t-0 py-3">
            <div className="flex-1 min-w-0 break-words">
              <p><strong className="font-semibold">{w.word}</strong> <span className="text-muted-foreground">{w.translation}</span></p>
              {w.context && <p className="text-sm text-muted-foreground mt-0.5">{w.context}</p>}
              <p className="text-sm text-muted-foreground mt-0.5">{dueLabel(w.next_review, now)}</p>
            </div>
            <button onClick={() => void speak(w.word, { rate: 0.9 })} aria-label={`Послушать ${w.word}`} className={ROW_ICON}>
              <Volume2 className="w-5 h-5" />
            </button>
            <button onClick={() => void remove(w)} aria-label={`Удалить ${w.word}`} className={`${ROW_ICON} -mr-3 hover:text-destructive`}>
              <Trash2 className="w-5 h-5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const ROW_ICON = 'shrink-0 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground transition-colors'

function Stats({ srs }: { srs: SRSState }) {
  const counts = BOXES.map((_, box) => VOCABULARY.filter((w) => (srs[w.id]?.box ?? 0) === box).length)
  const learned = counts[LAST_BOX]
  return (
    <div className="space-y-8">
      <section className="bg-tint-blue text-on-blue rounded-2xl p-6 sm:p-7">
        <p className="text-[52px] leading-none font-bold text-foreground">{learned}</p>
        <p className="mt-2 mb-4">выучено из {VOCABULARY.length}</p>
        <Progress value={learned / VOCABULARY.length} label="Выучено слов" />
      </section>
      <section>
        <h2 className="text-xl">Когда повторять</h2>
        <p className="text-muted-foreground mt-1 mb-5">Верный ответ отодвигает следующее повторение, ошибка возвращает слово в начало.</p>
        <ul className="space-y-3.5">
          {BOXES.map((label, box) => (
            <li key={label} className="flex items-center gap-4">
              <span className="w-20">{label}</span>
              <Progress value={counts[box] / VOCABULARY.length} label={label} track="bg-secondary" className="flex-1" />
              <span className="text-sm text-muted-foreground w-8 text-right">{counts[box]}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
