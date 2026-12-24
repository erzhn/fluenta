'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Lightbulb, MessageSquare, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { matchesAnswer, NEXT_AFTER_CORRECT } from '@/lib/answers'
import type { ExerciseItem, Lesson } from '@/lib/lessons-data'
import { PASS_THRESHOLD, xpForLesson } from '@/lib/lesson-progress'
import { shuffle } from '@/lib/shuffle'
import { speak, stopSpeaking } from '@/lib/speech'
import { triggerConfetti } from '@/components/ui/Confetti'
import { AnswerOptions, Feedback } from '@/components/ui/Answer'
import { Progress } from '@/components/ui/Progress'
import { Zhan } from '@/components/Zhan'
import { LessonNotes } from '@/components/LessonNotes'
import SpeakingExercise from './SpeakingExercise'

function shuffledWords(exercise: ExerciseItem): string[] {
  if (exercise.type !== 'build_sentence' || !exercise.words) return []
  return shuffle(exercise.words)
}

/** Таймер, который сам сбрасывается при уходе с шага. */
function useDelay() {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return {
    run: (action: () => void) => { timer.current = setTimeout(action, NEXT_AFTER_CORRECT) },
    cancel: () => clearTimeout(timer.current),
  }
}

const STEPS = ['Теория', 'Примеры', 'Упражнения', 'Тест'] as const
type Step = typeof STEPS[number]

/** Каркас шага: прогресс сверху, задание в середине, кнопка внизу. */
function StepFrame({ step, label, value, footer, children }: {
  step: Step
  label: string
  value: number
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col h-full">
      <Progress value={value} label={label} track="bg-card" />
      <p className="flex justify-between text-sm text-muted-foreground mt-2.5 mb-6">
        <span>{label}</span><span>Шаг {STEPS.indexOf(step) + 1} из {STEPS.length}</span>
      </p>
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-1 -m-1">{children}</div>
      {footer && <div className="shrink-0 pt-4">{footer}</div>}
    </div>
  )
}

const QUESTION = 'text-[26px] sm:text-[32px] font-semibold leading-snug tracking-[-0.035em] mb-7'

// ─── Шаг 1: теория ──────────────────────────────────────────
function TheoryStep({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  return (
    <StepFrame step="Теория" label={`Теория, ${lesson.level}, ${lesson.duration}`} value={1 / STEPS.length}
      footer={<button onClick={onNext} className="btn-violet w-full">К примерам</button>}>
      <div className="space-y-4">
        {lesson.theory.explanation.split('\n').filter(Boolean).map((para, i) => (
          <p key={i} className="text-[17px] leading-relaxed">{para}</p>
        ))}
      </div>
    </StepFrame>
  )
}

// ─── Шаг 2: примеры (карточки) ──────────────────────────────
function ExamplesStep({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const [cur, setCur] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [seen, setSeen] = useState<Set<number>>(new Set())
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const shouldStopRef = useRef(false)
  const ex = lesson.theory.examples[cur]
  const allSeen = seen.size === lesson.theory.examples.length

  function speakExample(id: string, text: string) {
    if (speakingId === id) {
      stopSpeaking()
      setSpeakingId(null)
      return
    }
    speak(text, {
      rate: 0.9,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId(null),
    })
  }

  async function playAll() {
    if (speakingId === 'all') {
      stopSpeaking()
      shouldStopRef.current = true
      setSpeakingId(null)
      return
    }
    shouldStopRef.current = false
    setSpeakingId('all')
    for (let i = 0; i < lesson.theory.examples.length; i++) {
      if (shouldStopRef.current) break
      await speak(lesson.theory.examples[i].english, { rate: 0.9 })
      if (shouldStopRef.current) break
      await new Promise(r => setTimeout(r, 500))
    }
    setSpeakingId(null)
  }

  function markSeen() {
    setSeen(s => new Set([...s, cur]))
    if (cur < lesson.theory.examples.length - 1) {
      setCur(n => n + 1)
      setFlipped(false)
    }
  }

  const total = lesson.theory.examples.length
  const FACE = 'absolute inset-0 rounded-3xl flex items-center justify-center p-8 text-center'
  return (
    <StepFrame step="Примеры" label={`Пример ${cur + 1} из ${total}`} value={seen.size / total}
      footer={allSeen
        ? <button onClick={onNext} className="btn-violet w-full">К упражнениям</button>
        : <button onClick={markSeen} disabled={seen.has(cur)} className="btn-violet w-full">Понятно</button>}>
      <div className="h-56 cursor-pointer select-none" style={{ perspective: 1000 }} onClick={() => setFlipped((f) => !f)}>
        <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.4 }}
          className="relative h-full" style={{ transformStyle: 'preserve-3d' }}>
          <div inert={flipped} className={`${FACE} bg-tint-blue`} style={{ backfaceVisibility: 'hidden' }}>
            <p className="text-2xl font-bold leading-snug">{ex.english}</p>
            <button onClick={(e) => { e.stopPropagation(); speakExample(`ex-${cur}`, ex.english) }} aria-label="Озвучить пример"
              className="absolute top-2 right-2 w-11 h-11 rounded-xl flex items-center justify-center text-on-blue">
              {speakingId === `ex-${cur}` ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
          <div inert={!flipped} className={`${FACE} bg-card`} style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <p className="text-2xl font-bold leading-snug">{ex.russian}</p>
          </div>
        </motion.div>
      </div>
      <div className="flex justify-center gap-6 mt-3 text-sm font-medium text-primary">
        <button onClick={() => setFlipped((f) => !f)}>{flipped ? 'Показать английский' : 'Показать перевод'}</button>
        <button onClick={playAll} className="inline-flex items-center gap-1.5">
          {speakingId === 'all' ? <><VolumeX className="w-4 h-4" />Стоп</> : <><Volume2 className="w-4 h-4" />Озвучить всё</>}
        </button>
      </div>
    </StepFrame>
  )
}

// ─── Шаг 3: упражнения ──────────────────────────────────────
function ExercisesStep({ lesson, onNext, module: mod }: { lesson: Lesson; onNext: () => void; module?: string }) {
  const [speakingDone, setSpeakingDone] = useState(false)
  const [cur, setCur] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [correct, setCorrect] = useState(false)
  const [input, setInput] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [built, setBuilt] = useState<string[]>([])
  const [avail, setAvail] = useState<string[]>(() => shuffledWords(lesson.exercises[0]))
  const ex = lesson.exercises[cur]
  const isLast = cur >= lesson.exercises.length - 1
  const delay = useDelay()

  function next() {
    delay.cancel()
    if (cur >= lesson.exercises.length - 1) { onNext(); return }
    setAnswered(false); setCorrect(false)
    setInput(''); setSelected(null); setBuilt([])
    setAvail(shuffledWords(lesson.exercises[cur + 1]))
    setCur(cur + 1)
  }

  function grade(ok: boolean) {
    setCorrect(ok); setAnswered(true)
  }

  function checkInput() {
    if (!answered && input.trim()) grade(matchesAnswer(input, ex))
  }

  function pickOption(option: string) {
    const ok = option === ex.answer
    setSelected(option)
    grade(ok)
    if (ok && !isLast) delay.run(next)
  }

  function addWord(word: string, index: number) {
    const sentence = [...built, word]
    setBuilt(sentence)
    setAvail(avail.filter((_, j) => j !== index))
    // Последнее слово на месте: предложение собрано, проверяем сразу.
    if (avail.length === 1) grade(matchesAnswer(sentence.join(' '), ex))
  }

  function resetWords() {
    setBuilt([])
    setAvail(shuffledWords(ex))
  }

  const parts = ex.type === 'fill_blank' ? ex.question.split('___') : []

  if (mod === 'speaking' && !speakingDone) {
    const sampleAnswer = lesson.theory?.examples?.[0]?.english ?? undefined
    return (
      <div className="flex flex-col h-full gap-4">
        <SpeakingExercise
          prompt={lesson.title}
          sampleAnswer={sampleAnswer}
          onComplete={() => setSpeakingDone(true)}
        />
        <button onClick={() => setSpeakingDone(true)} className="text-muted-foreground hover:text-foreground transition-colors">
          Пропустить и перейти к упражнениям
        </button>
      </div>
    )
  }

  const total = lesson.exercises.length
  const footer = answered
    ? <Feedback key={cur} correct={correct} answer={ex.answer} nextLabel={isLast ? 'К тесту' : 'Дальше'} onNext={next} />
    : ex.type === 'fill_blank'
      ? <button onClick={checkInput} disabled={!input.trim()} className="btn-violet w-full">Проверить</button>
      : ex.type === 'build_sentence' && built.length > 0 && (
        <button onClick={resetWords} className="w-full flex items-center justify-center gap-2 font-medium text-muted-foreground hover:text-foreground">
          <RotateCcw className="w-4 h-4" />Собрать заново
        </button>
      )

  return (
    <StepFrame step="Упражнения" label={`Упражнение ${cur + 1} из ${total}`} value={(cur + 1) / total} footer={footer}>
      <AnimatePresence mode="wait">
        <motion.div key={cur} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>

          {ex.type === 'fill_blank' && (
            <>
              <p className={`${QUESTION} !leading-relaxed !mb-4`}>
                {parts.map((part, i) => (
                  <span key={i}>
                    {part}
                    {i < parts.length - 1 && (
                      <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
                        autoFocus autoCapitalize="none" autoComplete="off" spellCheck={false}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); checkInput() } }}
                        disabled={answered} aria-label="Пропущенное слово"
                        className={`w-32 h-9 !text-[length:inherit] border-b-2 bg-transparent text-center outline-none ${
                          !answered ? 'border-foreground' : correct ? 'border-pen text-pen' : 'border-pen text-struck line-through decoration-pen'
                        }`} />
                    )}
                  </span>
                ))}
              </p>
              {ex.hint && !answered && (
                <p className="flex items-start gap-2 text-muted-foreground"><Lightbulb className="w-5 h-5 mt-0.5 text-primary" /> {ex.hint}</p>
              )}
            </>
          )}

          {ex.type === 'multiple_choice' && (
            <>
              <p className={QUESTION}>{ex.question}</p>
              <AnswerOptions options={ex.options} answer={ex.answer} picked={selected ?? undefined} onPick={pickOption} />
            </>
          )}

          {ex.type === 'build_sentence' && (
            <>
              <p className={QUESTION}>{ex.question || 'Собери предложение'}</p>
              <div className={`min-h-36 flex flex-wrap content-start gap-2.5 p-4 rounded-xl transition-colors ${
                !answered ? 'bg-tint-blue' : correct ? 'bg-tint-green' : 'bg-tint-coral'
              }`}>
                {built.length === 0 && <span className="text-muted-foreground">Нажимай на слова по порядку</span>}
                {built.map((w, i) => (
                  <button key={`b${i}`} disabled={answered}
                    onClick={() => { setBuilt((b) => b.filter((_, j) => j !== i)); setAvail((a) => [...a, w]) }}
                    className="px-4 rounded-xl text-lg font-medium bg-background">
                    {w}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5 mt-5">
                {avail.map((w, i) => (
                  <button key={`a${i}`} onClick={() => addWord(w, i)} disabled={answered} className="px-4 rounded-xl text-lg font-medium border-[1.5px] border-border hover:border-foreground">
                    {w}
                  </button>
                ))}
              </div>
            </>
          )}

        </motion.div>
      </AnimatePresence>
    </StepFrame>
  )
}

// ─── Шаг 4: тест ────────────────────────────────────────────
function QuizStep({ lesson, guest, alreadyCompleted, onFinish, onBack }: {
  lesson: Lesson
  guest: boolean
  alreadyCompleted: boolean
  onFinish: (score: number) => void
  onBack: () => void
}) {
  // Запоминаем на входе: после сохранения урок сразу станет пройденным.
  const [repeat] = useState(alreadyCompleted)
  const [cur, setCur] = useState(0)
  const [chosen, setChosen] = useState<string[]>([])
  const [finalScore, setFinalScore] = useState<number | null>(null)
  const q = lesson.quiz[cur]
  const picked = chosen.at(cur)
  const isLast = cur >= lesson.quiz.length - 1
  const delay = useDelay()

  function pick(option: string) {
    setChosen([...chosen, option])
    if (option === q.answer && !isLast) delay.run(next)
  }

  function next() {
    delay.cancel()
    if (!isLast) {
      setCur(cur + 1)
    } else {
      const score = chosen.filter((a, i) => a === lesson.quiz[i].answer).length
      setFinalScore(score)
      if (score / lesson.quiz.length >= PASS_THRESHOLD) {
        triggerConfetti()
        onFinish(score)
      }
    }
  }

  const total = lesson.quiz.length
  if (finalScore !== null) {
    const pass = finalScore / total >= PASS_THRESHOLD
    return (
      <div className="rounded-2xl p-8 text-center bg-tint-blue text-on-blue">
        <Zhan className="w-16 mx-auto mb-5" />
        <h2 className="text-foreground text-[28px] leading-tight mb-2">{pass ? 'Урок завершён!' : 'Почти получилось'}</h2>
        <p>{finalScore} из {total} правильно</p>
        <p className="mt-1">
          {!pass ? `Чтобы засчитать урок, ответь верно на ${Math.ceil(total * PASS_THRESHOLD)} из ${total}`
            : guest ? `Войди, чтобы сохранить урок и получить ${xpForLesson(lesson.level)} XP`
            : repeat ? 'Урок уже был пройден, XP за него начислены раньше'
            : <strong className="text-foreground">+{xpForLesson(lesson.level)} XP</strong>}
        </p>
        {pass && guest && <Link href="/auth/login" className="btn-violet w-full mt-6">Войти и сохранить</Link>}
        {pass
          ? guest
            ? <button onClick={onBack} className="w-full mt-2 font-medium">К списку уроков</button>
            : <button onClick={onBack} className="btn-violet w-full sm:w-auto mt-6">К списку уроков</button>
          : <button onClick={() => { setCur(0); setChosen([]); setFinalScore(null) }} className="btn-violet w-full sm:w-auto mt-6">
              <RotateCcw className="w-4 h-4" />Пройти тест снова
            </button>}
      </div>
    )
  }

  return (
    <StepFrame step="Тест" label={`Вопрос ${cur + 1} из ${total}`} value={(cur + 1) / total}
      footer={picked !== undefined && (
        <Feedback key={cur} correct={picked === q.answer} answer={q.answer} nextLabel={isLast ? 'Посмотреть результат' : 'Дальше'} onNext={next} />
      )}>
      <p className={QUESTION}>{q.question}</p>
      <AnswerOptions key={cur} options={q.options} answer={q.answer} picked={picked} onPick={pick} />
    </StepFrame>
  )
}

// ─── Плеер урока ────────────────────────────────────────────
export function LessonPlayer({ lesson, guest, alreadyCompleted, onBack, onComplete }: {
  lesson: Lesson
  /** Без входа урок сохраняется только в этом браузере. */
  guest: boolean
  alreadyCompleted: boolean
  onBack: () => void
  onComplete: (score: number) => void
}) {
  const [step, setStep] = useState<Step>('Теория')

  return (
    <div className="flex flex-col h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-4rem)] max-h-[860px]">
      <header className="flex items-center gap-1 mb-4 shrink-0">
        <button onClick={onBack} aria-label="Назад к урокам" className="w-11 -ml-2.5 flex items-center justify-center rounded-xl hover:bg-card">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="flex-1 min-w-0 truncate text-xl text-center sm:text-left sm:px-2">{lesson.title}</h1>
        <Link href={`/ai-tutor?topic=${encodeURIComponent(lesson.title)}`} aria-label="Спросить Zhan" title="Спросить Zhan"
          className="w-11 flex items-center justify-center rounded-xl hover:bg-card">
          <MessageSquare className="w-5 h-5" />
        </Link>
        <LessonNotes key={lesson.id} lessonId={lesson.id} />
      </header>

      <div className="flex-1 min-h-0">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }} className="h-full">
            {step === 'Теория' && <TheoryStep lesson={lesson} onNext={() => setStep('Примеры')} />}
            {step === 'Примеры' && <ExamplesStep lesson={lesson} onNext={() => setStep('Упражнения')} />}
            {step === 'Упражнения' && <ExercisesStep lesson={lesson} onNext={() => setStep('Тест')} module={'module' in lesson ? String(lesson.module) : undefined} />}
            {step === 'Тест' && <QuizStep lesson={lesson} guest={guest} alreadyCompleted={alreadyCompleted} onFinish={onComplete} onBack={onBack} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
