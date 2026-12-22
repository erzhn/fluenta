'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check, CheckCircle, ChevronLeft, Dumbbell, FlipHorizontal, Lightbulb, MessageSquare,
  PartyPopper, RotateCcw, Volume2, VolumeX, X, Zap,
} from 'lucide-react'
import { textTone } from '@/lib/utils'
import { NEXT_AFTER_CORRECT, sameAnswer } from '@/lib/answers'
import type { ExerciseItem, Lesson } from '@/lib/lessons-data'
import { LEVEL_COLORS } from '@/lib/levels'
import { PASS_THRESHOLD, xpForLesson } from '@/lib/lesson-progress'
import { speak, stopSpeaking } from '@/lib/speech'
import { triggerConfetti } from '@/components/ui/Confetti'
import { LessonNotes } from '@/components/LessonNotes'
import SpeakingExercise from './SpeakingExercise'

function shuffledWords(exercise: ExerciseItem): string[] {
  if (exercise.type !== 'build_sentence' || !exercise.words) return []
  return [...exercise.words].sort(() => Math.random() - 0.5)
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

// ─── Шаг 1: теория ──────────────────────────────────────────
function TheoryStep({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const c = LEVEL_COLORS[lesson.level]
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto pb-4">
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
          {lesson.theory.explanation.split('\n').filter(Boolean).map((para, i) => (
            <p key={i} className="text-foreground text-sm leading-relaxed">{para}</p>
          ))}
        </div>
      </div>
      <button
        onClick={onNext}
        className="btn-glow mt-4 w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90 active:scale-[0.98]"
        style={{ background: `linear-gradient(135deg, ${c}, ${c}99)` }}
      >
        Далее — Примеры →
      </button>
    </div>
  )
}

// ─── Шаг 2: примеры (карточки) ──────────────────────────────
function ExamplesStep({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const [cur, setCur] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [seen, setSeen] = useState<Set<number>>(new Set())
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const shouldStopRef = useRef(false)
  const c = LEVEL_COLORS[lesson.level]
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

  return (
    <div className="flex flex-col h-full">
      {/* Progress dots + Play all */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-1.5 flex-1 mr-3">
          {lesson.theory.examples.map((_, i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full transition-all"
              style={{ backgroundColor: seen.has(i) ? c : i === cur ? `${c}60` : 'var(--border)' }} />
          ))}
        </div>
        <button onClick={playAll} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors whitespace-nowrap">
          {speakingId === 'all' ? <><VolumeX className="w-3.5 h-3.5" /> Стоп</> : <><Volume2 className="w-3.5 h-3.5" /> Озвучить всё</>}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        {/* Flip card */}
        <div className="w-full max-w-sm cursor-pointer select-none" style={{ perspective: 1000 }} onClick={() => setFlipped(f => !f)}>
          <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.4 }}
            style={{ transformStyle: 'preserve-3d', position: 'relative', height: 160 }}>
            {/* Front — English */}
            <div className="absolute inset-0 bg-secondary border border-border rounded-2xl flex flex-col items-center justify-center p-6 text-center"
              style={{ backfaceVisibility: 'hidden' }}>
              <button
                onClick={(e) => { e.stopPropagation(); speakExample(`ex-${cur}`, ex.english) }} aria-label="Озвучить пример"
                className="absolute top-2 right-2 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
              >
                {speakingId === `ex-${cur}` ? <VolumeX className="w-4 h-4 text-primary animate-pulse" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <div className="text-muted-foreground text-[10px] uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <FlipHorizontal className="w-3 h-3" />English
              </div>
              <div className="text-foreground font-bold text-lg leading-snug">{ex.english}</div>
              <div className="text-primary text-xs mt-4 opacity-60">нажми чтобы перевернуть</div>
            </div>
            {/* Back — Russian */}
            <div className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-6 text-center"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', backgroundColor: `${c}12`, border: `1px solid ${c}30` }}>
              <div className="text-[10px] uppercase tracking-widest mb-3" style={{ color: textTone(c) }}>Русский</div>
              <div className="text-foreground font-bold text-lg">{ex.russian}</div>
            </div>
          </motion.div>
        </div>

        <p className="text-muted-foreground text-xs">
          {cur + 1} / {lesson.theory.examples.length}
        </p>
      </div>

      <div className="mt-4 space-y-2">
        {!seen.has(cur) && (
          <button onClick={markSeen}
            className="w-full py-3 rounded-2xl border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 text-sm font-medium transition-all">
            Понятно
          </button>
        )}
        {allSeen && (
          <button onClick={onNext}
            className="w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${c}, ${c}99)` }}>
            К упражнениям →
          </button>
        )}
      </div>
    </div>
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
  const c = LEVEL_COLORS[lesson.level]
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
    if (!answered && input.trim()) grade(sameAnswer(input, ex.answer))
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
    if (avail.length === 1) grade(sentence.join(' ') === ex.answer)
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
        <button onClick={() => setSpeakingDone(true)}
          className="text-muted-foreground hover:text-foreground text-sm text-center transition-colors">
          Пропустить → к упражнениям
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <span className="text-muted-foreground text-xs">Упражнение {cur + 1} из {lesson.exercises.length}</span>
        <div className="flex gap-1">
          {lesson.exercises.map((_, i) => (
            <div key={i} className="w-5 h-1.5 rounded-full transition-all"
              style={{ backgroundColor: i < cur ? c : i === cur ? `${c}80` : 'var(--border)' }} />
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-1 -mx-1 py-1">
        <AnimatePresence mode="wait">
          <motion.div key={cur} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>

            {ex.type === 'fill_blank' && (
              <div className="space-y-4">
                <div className="text-foreground font-medium text-base leading-loose flex flex-wrap items-center gap-x-1">
                  {parts.map((part, i) => (
                    <span key={i} className="flex items-center gap-1 flex-wrap">
                      <span>{part}</span>
                      {i < parts.length - 1 && (
                        <input type="text" value={input} onChange={e => !answered && setInput(e.target.value)}
                          autoFocus autoCapitalize="none" autoComplete="off" spellCheck={false}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); checkInput() } }}
                          disabled={answered} placeholder="______" aria-label="Пропущенное слово"
                          className={`w-28 border-b-2 bg-transparent text-center font-bold outline-none px-1 transition-colors ${
                            answered ? (correct ? 'border-[#10b981] text-emerald-600 dark:text-emerald-400' : 'border-[#ef4444] text-red-600 dark:text-red-400') : 'border-primary text-primary'
                          }`} />
                      )}
                    </span>
                  ))}
                </div>
                {ex.hint && !answered && <p className="text-muted-foreground text-xs flex items-start gap-1.5"><Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} /> {ex.hint}</p>}
              </div>
            )}

            {ex.type === 'multiple_choice' && (
              <div className="space-y-2.5">
                <p className="text-foreground font-medium text-sm mb-4">{ex.question}</p>
                {ex.options?.map(opt => (
                  <button key={opt} onClick={() => pickOption(opt)} disabled={answered}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      answered
                        ? opt === ex.answer ? 'border-[#10b981] bg-[#10b981]/15 text-emerald-600 dark:text-emerald-400'
                          : opt === selected ? 'border-[#ef4444] bg-[#ef4444]/15 text-red-600 dark:text-red-400'
                          : 'border-border text-muted-foreground'
                        : 'border-border text-foreground hover:border-primary/40'
                    }`}>
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {ex.type === 'build_sentence' && (
              <div className="space-y-4">
                <p className="text-muted-foreground text-sm">{ex.question || 'Собери предложение:'}</p>
                <div className="min-h-12 flex flex-wrap gap-2 p-3 rounded-xl border-2 border-dashed border-border bg-muted">
                  {built.length === 0 && <span className="text-muted-foreground text-sm self-center">Нажми на слова снизу...</span>}
                  {built.map((w, i) => (
                    <button key={`b${i}`} onClick={() => { if (answered) return; setBuilt(b => b.filter((_, j) => j !== i)); setAvail(a => [...a, w]) }} disabled={answered}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                        answered ? (correct ? 'bg-[#10b981]/15 border-[#10b981]/40 text-emerald-600 dark:text-emerald-400' : 'bg-[#ef4444]/15 border-[#ef4444]/40 text-red-600 dark:text-red-400')
                          : 'bg-primary/15 border-primary/40 text-primary hover:bg-primary/25'
                      }`}>
                      {w}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {avail.map((w, i) => (
                    <button key={`a${i}`} onClick={() => addWord(w, i)} disabled={answered}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium bg-secondary border border-border text-foreground hover:bg-secondary/70 transition-all">
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {answered && (
        <motion.div role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className={`mt-3 px-4 py-3 rounded-xl text-sm font-medium ${
            correct ? 'bg-[#10b981]/10 border border-[#10b981]/30 text-emerald-600 dark:text-emerald-400' : 'bg-[#ef4444]/10 border border-[#ef4444]/30 text-red-600 dark:text-red-400'
          }`}>
          <span className="inline-flex items-center gap-1.5">{correct ? <><Check className="w-4 h-4" strokeWidth={2.5} /> Правильно!</> : <><X className="w-4 h-4" strokeWidth={2.5} /> Правильный ответ: {ex.answer}</>}</span>
        </motion.div>
      )}

      <div className="mt-3">
        {!answered && ex.type === 'fill_blank' && (
          <button onClick={checkInput} disabled={!input.trim()}
            className="w-full py-3.5 rounded-2xl text-white font-bold text-sm disabled:opacity-40 transition-all hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${c}, ${c}99)` }}>
            Проверить
          </button>
        )}
        {answered && (
          <button onClick={next} autoFocus
            className="w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${c}, ${c}99)` }}>
            {!isLast ? 'Следующее упражнение →' : 'К тесту →'}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Шаг 4: тест ────────────────────────────────────────────
function QuizStep({ lesson, alreadyCompleted, onFinish, onBack }: {
  lesson: Lesson
  alreadyCompleted: boolean
  onFinish: (score: number) => void
  onBack: () => void
}) {
  // Запоминаем на входе: после сохранения урок сразу станет пройденным.
  const [repeat] = useState(alreadyCompleted)
  const [cur, setCur] = useState(0)
  const [chosen, setChosen] = useState<string[]>([])
  const [finalScore, setFinalScore] = useState<number | null>(null)
  const c = LEVEL_COLORS[lesson.level]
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

  if (finalScore !== null) {
    const pass = finalScore / lesson.quiz.length >= PASS_THRESHOLD
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-4">
        <div className="mb-4">{pass ? <PartyPopper className="w-14 h-14 text-emerald-600 dark:text-emerald-400" strokeWidth={1.25} /> : <Dumbbell className="w-14 h-14 text-amber-600 dark:text-amber-400" strokeWidth={1.25} />}</div>
        <h2 className="text-foreground font-black text-xl mb-2">{pass ? 'Урок завершён!' : 'Попробуй снова'}</h2>
        <p className="text-muted-foreground text-sm mb-2">{finalScore} из {lesson.quiz.length} правильно</p>
        {pass && (
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-sm mb-6">
            {repeat
              ? <span className="text-muted-foreground font-medium">Урок уже был пройден, XP за него начислены раньше</span>
              : <><Zap className="w-4 h-4" />+{xpForLesson(lesson.level)} XP</>}
          </div>
        )}
        {pass && (
          <button onClick={onBack}
            className="px-6 py-3 rounded-2xl bg-primary text-white text-sm font-bold hover:opacity-90 transition-opacity">
            К списку уроков
          </button>
        )}
        {!pass && (
          <button onClick={() => { setCur(0); setChosen([]); setFinalScore(null) }}
            className="flex items-center gap-2 mt-4 px-6 py-3 rounded-2xl border border-border text-foreground text-sm font-bold hover:border-primary/40 transition-all">
            <RotateCcw className="w-4 h-4" />Пройти тест снова
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <span className="text-muted-foreground text-xs">Вопрос {cur + 1} из {lesson.quiz.length}</span>
        <div className="flex gap-1">
          {lesson.quiz.map((_, i) => (
            <div key={i} className="w-4 h-1.5 rounded-full transition-all"
              style={{ backgroundColor: i < cur ? c : i === cur ? `${c}80` : 'var(--border)' }} />
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-1 -mx-1 py-1">
        <p className="text-foreground font-medium text-sm mb-4">{q.question}</p>
        {q.options.map(opt => (
          <button key={`${cur}-${opt}`} onClick={() => pick(opt)} disabled={picked !== undefined}
            className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
              picked === undefined ? 'border-border text-foreground hover:border-primary/40'
                : opt === q.answer ? 'border-[#10b981] bg-[#10b981]/15 text-emerald-600 dark:text-emerald-400'
                : opt === picked ? 'border-[#ef4444] bg-[#ef4444]/15 text-red-600 dark:text-red-400'
                : 'border-border text-muted-foreground'
            }`}>
            {opt}
          </button>
        ))}
      </div>

      {picked !== undefined && (
        <>
          <p role="status" className="sr-only">{picked === q.answer ? 'Правильно' : `Неправильно. Правильный ответ: ${q.answer}`}</p>
          <button onClick={next} autoFocus
            className="mt-4 w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${c}, ${c}99)` }}>
            {isLast ? 'Посмотреть результат' : 'Следующий вопрос →'}
          </button>
        </>
      )}
    </div>
  )
}

// ─── Плеер урока ────────────────────────────────────────────
const STEPS = ['Теория', 'Примеры', 'Упражнения', 'Тест'] as const
type Step = typeof STEPS[number]

export function LessonPlayer({ lesson, alreadyCompleted, onBack, onComplete }: {
  lesson: Lesson
  alreadyCompleted: boolean
  onBack: () => void
  onComplete: (score: number) => void
}) {
  const [step, setStep] = useState<Step>('Теория')
  const stepIdx = STEPS.indexOf(step)
  const c = LEVEL_COLORS[lesson.level]

  return (
    <div className="flex flex-col h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-8rem)] max-h-[800px]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5 shrink-0">
        <button onClick={onBack}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm transition-colors">
          <ChevronLeft className="w-4 h-4" />Назад
        </button>
        <div className="flex-1" />
        <Link href={`/ai-tutor?topic=${encodeURIComponent(lesson.title)}`}
          className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
          <MessageSquare className="w-3.5 h-3.5" />Спросить Zhan
        </Link>
        <LessonNotes key={lesson.id} lessonId={lesson.id} />
        <span className="text-xs font-black px-2.5 py-1 rounded-lg"
          style={{ backgroundColor: `${c}20`, color: textTone(c) }}>
          {lesson.level}
        </span>
        <span className="text-muted-foreground text-xs hidden sm:inline">{lesson.duration}</span>
      </div>

      <h1 className="text-foreground font-black text-lg mb-4 shrink-0">{lesson.title}</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-1 mb-6 shrink-0">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-1 flex-1">
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex-1 justify-center ${
              i < stepIdx ? 'text-emerald-600 dark:text-emerald-400' : i === stepIdx ? 'text-foreground' : 'text-muted-foreground'
            }`} style={i === stepIdx ? { backgroundColor: `${c}20`, color: textTone(c) } : {}}>
              {i < stepIdx && <CheckCircle className="w-3 h-3 shrink-0" />}
              <span className="hidden sm:inline">{s}</span>
              <span className="sm:hidden">{i + 1}</span>
            </div>
            {i < STEPS.length - 1 && <div className="w-3 h-px bg-secondary shrink-0" />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="flex-1 min-h-0 overflow-hidden p-1 -m-1">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }} className="h-full">
            {step === 'Теория' && <TheoryStep lesson={lesson} onNext={() => setStep('Примеры')} />}
            {step === 'Примеры' && <ExamplesStep lesson={lesson} onNext={() => setStep('Упражнения')} />}
            {step === 'Упражнения' && <ExercisesStep lesson={lesson} onNext={() => setStep('Тест')} module={'module' in lesson ? String(lesson.module) : undefined} />}
            {step === 'Тест' && <QuizStep lesson={lesson} alreadyCompleted={alreadyCompleted} onFinish={onComplete} onBack={onBack} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
