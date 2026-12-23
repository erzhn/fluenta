'use client'

import { WithLevel } from '@/components/WithLevel'
import type { Level } from '@/lib/levels'
import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Play, RefreshCw, Sparkles, Square } from 'lucide-react'
import { TextQuestions, TextResult } from '@/components/TextQuestions'
import { Chip, LevelTabs } from '@/components/ui/Chip'
import { PageHero } from '@/components/ui/PageHero'
import { speak, stopSpeaking } from '@/lib/speech'
import { nextText, type ListeningText } from '@/lib/listening-data'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { toast } from '@/components/ui/Toast'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { awardOnce, XP_REWARDS } from '@/lib/xp'

const SPEEDS = [{ rate: 0.8, label: 'Медленно' }, { rate: 1, label: 'Обычно' }, { rate: 1.2, label: 'Быстро' }]
/** Высота столбиков дорожки, px. */
const BARS = Array.from({ length: 28 }, (_, i) => Math.round(12 + 34 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.35))))
const SECONDARY = 'min-h-12 inline-flex items-center justify-center gap-2 rounded-2xl bg-card hover:bg-secondary font-medium transition-colors disabled:opacity-60'

export default function ListeningPage() {
  return <WithLevel>{(level) => <Listening startLevel={level} />}</WithLevel>
}

function Listening({ startLevel }: { startLevel: Level }) {
  const [activeLevel, setActiveLevel] = useState(startLevel)
  const [entry, setEntry] = useState<ListeningText>(() => nextText(startLevel))
  const topRef = useRef<HTMLDivElement>(null)
  const [speed, setSpeed] = useState(1.0)
  const [playing, setPlaying] = useState(false)
  const [showText, setShowText] = useState(false)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [generatingAI, setGeneratingAI] = useState(false)

  const scrollToRecord = () => topRef.current?.scrollIntoView({ block: 'start' })

  function selectLevel(level: Level) {
    stopSpeaking()
    setActiveLevel(level)
    setEntry(nextText(level))
    setPlaying(false)
    setShowText(false)
    setAnswers({})
  }

  function openNext() {
    stopSpeaking()
    scrollToRecord()
    setEntry(nextText(activeLevel, entry.id))
    setPlaying(false)
    setShowText(false)
    setAnswers({})
  }

  async function handlePlay() {
    if (playing) {
      stopSpeaking()
      setPlaying(false)
      return
    }
    setPlaying(true)
    await speak(entry.text, {
      rate: speed,
      onEnd: () => setPlaying(false),
    })
  }

  async function generateAI() {
    scrollToRecord()
    setGeneratingAI(true)
    try {
      const data = await postJSON<Omit<ListeningText, 'id' | 'level'>>('/api/ai/generate-listening', { level: activeLevel })
      if (data.title && data.text && data.questions) {
        stopSpeaking()
        setEntry({
          id: `ai-${Date.now()}`,
          level: activeLevel,
          title: data.title,
          text: data.text,
          questions: data.questions,
        })
        setPlaying(false)
        setShowText(false)
        setAnswers({})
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
  const correctCount = entry.questions.filter((q, i) => answers[i] === q.answer).length

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-8">
      <div ref={topRef}>
        <PageHero title="Аудирование" subtitle="Послушай запись и ответь на вопросы" />
        <LevelTabs value={activeLevel} onChange={selectLevel} />
      </div>

      {generatingAI ? <SkeletonCard /> : (
        <div key={entry.id} className="anim-up space-y-8">
          <section aria-label="Запись" className="bg-tint-blue rounded-3xl p-5 sm:p-6 text-center">
            <h2 className="text-xl text-left">{entry.title}</h2>
            <button onClick={handlePlay} aria-label={playing ? 'Остановить' : 'Слушать'}
              className="w-16 h-16 mx-auto mt-4 rounded-full bg-primary-solid text-white flex items-center justify-center">
              {playing ? <Square className="w-6 h-6 fill-current" /> : <Play className="w-7 h-7 ml-1 fill-current" />}
            </button>
            <div aria-hidden className="flex items-center justify-center gap-1.5 h-12 my-4">
              {BARS.map((height, i) => (
                <motion.span key={i} className={`w-1 rounded-full ${playing ? 'bg-primary-solid' : 'bg-on-blue/40'}`} style={{ height }}
                  animate={{ scaleY: playing ? [1, 0.4, 1] : 1 }}
                  transition={playing ? { duration: 0.7 + (i % 5) * 0.12, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }} />
              ))}
            </div>
            <div role="group" aria-label="Скорость" className="flex flex-wrap justify-center gap-2">
              {SPEEDS.map(({ rate, label }) => (
                <Chip key={rate} active={speed === rate} onClick={() => setSpeed(rate)} className={speed === rate ? '' : '!bg-background'}>{label}</Chip>
              ))}
            </div>
            <button onClick={() => setShowText((v) => !v)} aria-expanded={showText}
              className="mt-3 inline-flex items-center gap-2 font-medium text-on-blue">
              {showText ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}{showText ? 'Скрыть текст' : 'Показать текст'}
            </button>
            {showText && <p className="mt-2 text-left text-lg leading-relaxed whitespace-pre-line">{entry.text}</p>}
          </section>

          <section className="space-y-6">
            <h2 className="text-xl">Вопросы к записи</h2>
            <TextQuestions questions={entry.questions} answers={answers} onAnswer={answerQuestion} />
            {allAnswered && <TextResult correct={correctCount} total={entry.questions.length} />}
          </section>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <button onClick={openNext} className={SECONDARY}><RefreshCw className="w-5 h-5" />Новая запись</button>
        <button onClick={generateAI} disabled={generatingAI} className={SECONDARY}>
          <Sparkles className="w-5 h-5 text-primary" />{generatingAI ? 'Создаём...' : 'Создать запись с AI'}
        </button>
      </div>
    </div>
  )
}
