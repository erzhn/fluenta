'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, MicOff, Volume2, ChevronRight, RotateCcw, Loader2, CheckCircle, GraduationCap, PartyPopper } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { toast } from '@/components/ui/Toast'
import { useRecognition } from '@/hooks/useRecognition'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { speak, stopSpeaking } from '@/lib/speech'
import { awardXP, XP_REWARDS } from '@/lib/xp'

// ─── Data ──────────────────────────────────────────────────────────────
const TOPICS = {
  Home: [
    'Describe your home. What is it like?',
    'Do you live in a house or a flat?',
    'What do you like most about your home?',
  ],
  'Work/Study': [
    'Do you work or are you a student?',
    'What do you enjoy most about your job or studies?',
    'Do you think your work or studies will change in the future?',
  ],
  'Free Time': [
    'What do you like to do in your free time?',
    'Has your idea of free time changed since you were younger?',
    'Do you prefer spending your free time alone or with others?',
  ],
  Travel: [
    'Do you like travelling?',
    'What is your favourite place you have visited?',
    'Would you like to live in another country?',
  ],
}

const CUE_CARDS = [
  {
    title: 'Describe a skill you would like to learn',
    bullets: ['What it is', 'Why you want to learn it', 'How you would learn it', 'How it would benefit you'],
  },
  {
    title: 'Describe a memorable journey or trip',
    bullets: ['Where you went', 'Who you went with', 'What you did there', 'Why it was memorable'],
  },
  {
    title: 'Describe a person who has influenced you',
    bullets: ['Who this person is', 'How you know them', 'In what way they influenced you', 'Why they are important to you'],
  },
  {
    title: 'Describe a book, film or TV show you enjoyed',
    bullets: ['What it is called', 'What it is about', 'Why you chose it', 'What you learned or felt'],
  },
]

const PART3_QUESTIONS = [
  ['Do you think it is ever too late to learn a new skill?', 'How has technology changed the way people learn?', 'Which skills do you think will be most valuable in the future?'],
  ['Why do people enjoy travelling?', 'Do you think tourism has a negative impact on local cultures?', 'How might travel change in the next 20 years?'],
  ['What qualities make a good role model?', 'Do celebrities have a responsibility to be role models?', 'Who do you think influences young people the most today?'],
  ['Do you think reading is becoming less popular?', 'How has streaming changed the entertainment industry?', 'Should art and literature be taught in schools? Why?'],
]

function pickPart1Questions(): string[] {
  const topicKeys = Object.keys(TOPICS) as (keyof typeof TOPICS)[]
  const shuffled = [...topicKeys].sort(() => Math.random() - 0.5)
  const primary = shuffled[0]
  const secondary = shuffled[1]
  const qs = [...TOPICS[primary]]
  qs.push(TOPICS[secondary][Math.floor(Math.random() * TOPICS[secondary].length)])
  return qs
}

function pickCard() {
  return Math.floor(Math.random() * CUE_CARDS.length)
}

interface FeedbackResult {
  fluency: number
  lexical: number
  grammar: number
  pronunciation: number
  band: number
  tips: string[]
}

type Phase = 'intro' | 'speaking' | 'done'

// ─── Component ─────────────────────────────────────────────────────────
export default function IELTSSpeakingPage() {
  const [part, setPart] = useState(0) // 0 = не начат, 1–3 = части экзамена, 4 = всё готово
  const [phase, setPhase] = useState<Phase>('intro')
  const [questionIdx, setQuestionIdx] = useState(0)
  const [part1Questions, setPart1Questions] = useState<string[]>(pickPart1Questions)
  const [cardIdx, setCardIdx] = useState(pickCard)
  const [transcript, setTranscript] = useState('')
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null)
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [ttsActive, setTtsActive] = useState(false)
  const [showDoneMsg, setShowDoneMsg] = useState(false)
  const speech = useRecognition()
  const { recording, transcript: partTranscript } = speech
  const maxSpeakTime = part === 2 ? 120 : 90

  useEffect(() => stopSpeaking, [])

  async function readQuestion(text: string) {
    setTtsActive(true)
    await speak(text, { rate: 0.9 })
    setTtsActive(false)
  }

  function openPart(nextPart: number, nextQuestion = 0) {
    setPart(nextPart)
    setQuestionIdx(nextQuestion)
    setPhase('intro')
    if (nextPart === 1) void readQuestion(part1Questions[nextQuestion])
    if (nextPart === 3) void readQuestion(PART3_QUESTIONS[cardIdx][nextQuestion])
  }

  function startRecording() {
    stopSpeaking()
    // Запись закончилась: нажали «Остановить», вышло время или браузер перестал слушать.
    const started = speech.start(() => setPhase('done'), true)
    if (started) setPhase('speaking')
    else setPart(0)
  }

  function openPartAfterMessage(nextPart: number) {
    setShowDoneMsg(true)
    setTimeout(() => { setShowDoneMsg(false); openPart(nextPart) }, 1500)
  }

  function submitAnswer() {
    const answer = partTranscript || '(no answer)'
    const label = part === 2 ? 'Part 2 (Long Turn)' : `Part ${part} Q${questionIdx + 1}`
    setTranscript((t) => `${t}\n${label}: ${answer}`)
    speech.reset()

    const questions = part === 1 ? part1Questions : part === 3 ? PART3_QUESTIONS[cardIdx] : []
    if (questionIdx < questions.length - 1) openPart(part, questionIdx + 1)
    else if (part === 3) openPart(4)
    else openPartAfterMessage(part + 1)
  }

  async function getFeedback() {
    setFeedbackLoading(true)
    try {
      setFeedback(await postJSON<FeedbackResult>('/api/ai/ielts-feedback', { transcript }))
      void awardXP(XP_REWARDS.AI_CONVERSATION)
    } catch (error) {
      toast(apiErrorMessage(error), 'error')
    } finally {
      setFeedbackLoading(false)
    }
  }

  function reset() {
    stopSpeaking()
    speech.reset()
    setPart(0); setPhase('intro'); setQuestionIdx(0)
    setTranscript(''); setFeedback(null)
    setPart1Questions(pickPart1Questions()); setCardIdx(pickCard())
  }

  const bandColor = !feedback ? '' : feedback.band >= 7 ? 'text-emerald-600 dark:text-emerald-400' : feedback.band >= 5 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'

  // ─── Render ──────────────────────────────────────────────────────────
  return (
    <div>
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <PageHero className="flex-1" title="IELTS Speaking" icon={GraduationCap} accent="#f43f5e" motif="pulse"
            subtitle="Симуляция экзамена с AI-оценкой" />
          {part > 0 && part < 4 && (
            <div className="flex gap-1.5">
              {[1, 2, 3].map(p => (
                <div key={p} className="w-8 h-1.5 rounded-full transition-all"
                  style={{ backgroundColor: p < part ? '#10b981' : p === part ? 'var(--primary)' : 'var(--border)' }} />
              ))}
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">

          {/* ── Start Screen ── */}
          {part === 0 && (
            <motion.div key="start" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <div className="text-center space-y-3">
                <GraduationCap className="w-12 h-12 mx-auto text-primary" strokeWidth={1.5} />
                <h2 className="text-foreground font-bold text-xl">Готовы к экзамену?</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Симуляция IELTS Speaking состоит из 3 частей. Говорите чётко по-английски — AI оценит вас по официальным критериям.
                </p>
              </div>
              <div className="space-y-2">
                {[
                  { label: 'Часть 1', desc: 'Введение — 4 вопроса на общие темы', time: '~4 мин' },
                  { label: 'Часть 2', desc: 'Монолог по карточке (60 сек подготовка + 2 мин речь)', time: '~3 мин' },
                  { label: 'Часть 3', desc: 'Дискуссия — 3 развёрнутых вопроса', time: '~4 мин' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted border border-border">
                    <div className="w-16 text-xs font-bold text-primary shrink-0">{item.label}</div>
                    <div className="flex-1 text-sm text-foreground/80">{item.desc}</div>
                    <div className="text-xs text-muted-foreground shrink-0">{item.time}</div>
                  </div>
                ))}
              </div>
              <button onClick={() => openPart(1)}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, var(--primary), #6d28d9)' }}>
                Начать экзамен →
              </button>
            </motion.div>
          )}

          {/* ── Part 1 ── */}
          {part === 1 && (
            <motion.div key={`p1-${questionIdx}-${phase}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="px-2.5 py-1 rounded-lg bg-primary/15 text-primary font-semibold text-xs">Часть 1</span>
                <span>Вопрос {questionIdx + 1} из {part1Questions.length}</span>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <p className="text-foreground font-bold text-lg leading-snug">{part1Questions[questionIdx]}</p>
                <button onClick={() => void readQuestion(part1Questions[questionIdx])} disabled={ttsActive}
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-40">
                  <Volume2 className="w-4 h-4" />
                  {ttsActive ? 'Читает...' : 'Озвучить вопрос'}
                </button>
              </div>

              {phase === 'intro' && (
                <button onClick={startRecording}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-foreground font-bold text-sm transition-all hover:opacity-90 border border-border bg-card hover:bg-secondary/70">
                  <Mic className="w-5 h-5 text-primary" />
                  Начать ответ
                </button>
              )}

              {(phase === 'speaking' || phase === 'done') && (
                <RecordingPanel
                  recording={recording}
                  partTranscript={partTranscript}
                  maxTime={maxSpeakTime}
                  onStop={speech.stop}
                  onSubmit={submitAnswer}
                  phase={phase}
                  showDoneMsg={showDoneMsg}
                />
              )}
            </motion.div>
          )}

          {/* ── Part 2 ── */}
          {part === 2 && (
            <motion.div key={`p2-${phase}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="px-2.5 py-1 rounded-lg bg-[#f59e0b]/15 text-amber-600 dark:text-amber-400 font-semibold text-xs">Часть 2</span>
                <span>Монолог по карточке</span>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <p className="text-foreground font-bold text-lg">{CUE_CARDS[cardIdx].title}</p>
                <ul className="space-y-2">
                  {CUE_CARDS[cardIdx].bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                      <span className="text-primary mt-0.5">•</span>{b}
                    </li>
                  ))}
                </ul>
              </div>

              {phase === 'intro' && !showDoneMsg && <PrepCountdown onDone={startRecording} />}

              {phase === 'speaking' && (
                <RecordingPanel
                  recording={recording}
                  partTranscript={partTranscript}
                  maxTime={maxSpeakTime}
                  onStop={speech.stop}
                  onSubmit={submitAnswer}
                  phase={phase}
                  showDoneMsg={false}
                />
              )}

              {phase === 'done' && (
                <RecordingPanel
                  recording={false}
                  partTranscript={partTranscript}
                  maxTime={maxSpeakTime}
                  onStop={speech.stop}
                  onSubmit={submitAnswer}
                  phase="done"
                  showDoneMsg={showDoneMsg}
                />
              )}
            </motion.div>
          )}

          {/* ── Part 3 ── */}
          {part === 3 && (
            <motion.div key={`p3-${questionIdx}-${phase}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="px-2.5 py-1 rounded-lg bg-[#ef4444]/15 text-red-600 dark:text-red-400 font-semibold text-xs">Часть 3</span>
                <span>Дискуссия {questionIdx + 1} из {PART3_QUESTIONS[cardIdx].length}</span>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <p className="text-foreground font-bold text-lg leading-snug">{PART3_QUESTIONS[cardIdx][questionIdx]}</p>
                <button onClick={() => void readQuestion(PART3_QUESTIONS[cardIdx][questionIdx])} disabled={ttsActive}
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-40">
                  <Volume2 className="w-4 h-4" />
                  {ttsActive ? 'Читает...' : 'Озвучить вопрос'}
                </button>
              </div>

              {phase === 'intro' && (
                <button onClick={startRecording}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-foreground font-bold text-sm transition-all hover:opacity-90 border border-border bg-card hover:bg-secondary/70">
                  <Mic className="w-5 h-5 text-primary" />
                  Начать ответ
                </button>
              )}

              {(phase === 'speaking' || phase === 'done') && (
                <RecordingPanel
                  recording={recording}
                  partTranscript={partTranscript}
                  maxTime={maxSpeakTime}
                  onStop={speech.stop}
                  onSubmit={submitAnswer}
                  phase={phase}
                  showDoneMsg={showDoneMsg}
                />
              )}
            </motion.div>
          )}

          {/* ── All Done / Feedback ── */}
          {part === 4 && (
            <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              className="space-y-4">
              {!feedback && !feedbackLoading && (
                <div className="bg-card border border-border rounded-2xl p-6 text-center space-y-4">
                  <PartyPopper className="w-12 h-12 mx-auto text-primary" strokeWidth={1.5} />
                  <h2 className="text-foreground font-bold text-xl">Экзамен завершён!</h2>
                  <p className="text-muted-foreground text-sm">Нажмите кнопку ниже, чтобы получить оценку IELTS от AI-экзаменатора.</p>
                  <button onClick={getFeedback}
                    className="w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, var(--primary), #6d28d9)' }}>
                    Получить оценку IELTS
                  </button>
                </div>
              )}

              {feedbackLoading && (
                <div className="bg-card border border-border rounded-2xl p-10 flex flex-col items-center gap-4">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  <p className="text-muted-foreground text-sm">AI-экзаменатор анализирует ответы...</p>
                </div>
              )}

              {feedback && !feedbackLoading && (
                <div className="space-y-4">
                  <div className="bg-card border border-border rounded-2xl p-6 text-center space-y-2">
                    <p className="text-muted-foreground text-sm">Общий балл IELTS</p>
                    <div className={`text-7xl font-black tabular-nums ${bandColor}`}>{feedback.band}</div>
                    <p className="text-muted-foreground text-xs">из 9 возможных</p>
                  </div>

                  <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                    <h3 className="text-foreground font-bold text-sm">Критерии</h3>
                    {[
                      { label: 'Fluency & Coherence', score: feedback.fluency },
                      { label: 'Lexical Resource', score: feedback.lexical },
                      { label: 'Grammatical Range', score: feedback.grammar },
                      { label: 'Pronunciation', score: feedback.pronunciation },
                    ].map(({ label, score }) => (
                      <div key={label} className="space-y-1.5">
                        <div className="flex justify-between text-sm">
                          <span className="text-foreground/80">{label}</span>
                          <span className="text-foreground font-bold">{score}/9</span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(score / 9) * 100}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="h-2 rounded-full"
                            style={{ background: 'linear-gradient(90deg, var(--primary), #6d28d9)' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                    <h3 className="text-foreground font-bold text-sm">Советы по улучшению</h3>
                    <ul className="space-y-2.5">
                      {feedback.tips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm text-foreground/80">
                          <span className="text-primary font-bold shrink-0">{i + 1}.</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button onClick={reset}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border border-border text-foreground font-bold text-sm hover:border-primary/40 hover:bg-secondary/70 transition-all">
                    <RotateCcw className="w-4 h-4" />
                    Попробовать снова
                  </button>
                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}

// ─── Recording Panel ────────────────────────────────────────────────────────
interface RecordingPanelProps {
  recording: boolean
  partTranscript: string
  maxTime: number
  phase: Phase
  showDoneMsg: boolean
  onStop: () => void
  onSubmit: () => void
}

/** Секунды до нуля, затем onDone. Отсчёт идёт от момента появления компонента. */
function useCountdown(seconds: number, onDone: () => void) {
  const [left, setLeft] = useState(seconds)
  const callback = useRef(onDone)
  useEffect(() => { callback.current = onDone })
  useEffect(() => {
    const deadline = Date.now() + seconds * 1000
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setLeft(next)
      if (next === 0) {
        clearInterval(timer)
        callback.current()
      }
    }, 250)
    return () => clearInterval(timer)
  }, [seconds])
  return left
}

const PREP_SECONDS = 60

function PrepCountdown({ onDone }: { onDone: () => void }) {
  const left = useCountdown(PREP_SECONDS, onDone)
  return (
    <div className="bg-card border border-border rounded-2xl p-5 text-center space-y-3">
      <p className="text-muted-foreground text-sm">Время на подготовку</p>
      <div className="text-5xl font-black text-foreground tabular-nums">{left}</div>
      <div className="w-full bg-secondary rounded-full h-1.5">
        <div className="bg-primary h-1.5 rounded-full transition-all" style={{ width: `${(left / PREP_SECONDS) * 100}%` }} />
      </div>
      <button onClick={onDone} className="px-5 py-2.5 rounded-xl bg-primary-solid text-white text-sm font-semibold">Начать раньше</button>
    </div>
  )
}

function SpeakTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const left = useCountdown(seconds, onDone)
  return (
    <>
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
        <span className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm font-semibold">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />Запись
        </span>
        <span className="text-foreground font-bold tabular-nums text-sm">{left} с</span>
      </div>
      <div className="w-full bg-secondary rounded-full h-1">
        <div className="bg-red-500 h-1 rounded-full transition-all" style={{ width: `${(left / seconds) * 100}%` }} />
      </div>
    </>
  )
}

function RecordingPanel({ recording, partTranscript, maxTime, phase, showDoneMsg, onStop, onSubmit }: RecordingPanelProps) {
  if (showDoneMsg) {
    return (
      <div className="flex items-center justify-center gap-3 py-5 rounded-2xl bg-card border border-border">
        <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        <span className="text-foreground/80 text-sm">Хорошо, переходим к следующему вопросу...</span>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {phase === 'speaking' && <SpeakTimer seconds={maxTime} onDone={onStop} />}

      {partTranscript && (
        <div className="px-4 py-3 rounded-xl bg-muted border border-border text-sm text-foreground/80 min-h-[60px] leading-relaxed">
          {partTranscript}
        </div>
      )}

      <div className="flex gap-3">
        {recording && (
          <button onClick={onStop}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border border-[#ef4444]/30 bg-[#ef4444]/10 text-red-600 dark:text-red-400 font-bold text-sm hover:bg-[#ef4444]/20 transition-all">
            <MicOff className="w-4 h-4" />
            Остановить
          </button>
        )}
        {phase === 'done' && (
          <button onClick={onSubmit}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-sm transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, var(--primary), #6d28d9)' }}>
            Следующий вопрос
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
