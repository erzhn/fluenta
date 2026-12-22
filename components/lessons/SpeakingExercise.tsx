'use client'
import { useState } from 'react'
import { useRecognition } from '@/hooks/useRecognition'
import { count, WORDS } from '@/lib/plural'
import { speak } from '@/lib/speech'
import { Mic, MicOff, Volume2, CheckCircle, MessageSquare } from 'lucide-react'

interface Props {
  prompt: string
  sampleAnswer?: string
  onComplete?: () => void
}

export default function SpeakingExercise({ prompt, sampleAnswer, onComplete }: Props) {
  const [done, setDone] = useState(false)
  const speech = useRecognition()
  const transcript = speech.transcript
  const phase = speech.recording ? 'listening' : done ? 'done' : 'ready'

  function startListening() {
    setDone(false)
    speech.start(() => setDone(true), true)
  }

  async function listenSample() {
    if (sampleAnswer) await speak(sampleAnswer, { rate: 0.9 })
  }

  const wordCount = transcript.trim().split(/\s+/).filter(Boolean).length

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <div className="bg-primary/10 border border-primary/30 rounded-xl p-4">
        <p className="text-foreground text-sm font-medium mb-1 flex items-center gap-1.5"><MessageSquare className="w-4 h-4" strokeWidth={1.75} /> Говори на тему:</p>
        <p className="text-primary text-base">{prompt}</p>
      </div>

      {transcript && (
        <div className="bg-muted rounded-xl p-4 min-h-[80px]">
          <p className="text-foreground text-sm">{transcript}</p>
        </div>
      )}

      <div className="flex gap-3 flex-wrap">
        {phase === 'ready' && (
          <button onClick={startListening}
            className="flex items-center gap-2 px-5 py-3 bg-primary-solid hover:opacity-90 text-white rounded-xl font-semibold transition-all disabled:opacity-40">
            <Mic className="w-4 h-4" /> Начать говорить
          </button>
        )}

        {phase === 'listening' && (
          <button onClick={speech.stop}
            className="flex items-center gap-2 px-5 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all animate-pulse">
            <MicOff className="w-4 h-4" /> Остановить
          </button>
        )}

        {phase === 'done' && (
          <>
            <button onClick={startListening}
              className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-secondary/70 text-foreground rounded-xl text-sm transition-all">
              <Mic className="w-4 h-4" /> Ещё раз
            </button>
            {sampleAnswer && (
              <button onClick={listenSample}
                className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-secondary/70 text-foreground rounded-xl text-sm transition-all">
                <Volume2 className="w-4 h-4" /> Образец ответа
              </button>
            )}
            {wordCount >= 5 && (
              <button onClick={onComplete}
                className="flex items-center gap-2 px-4 py-2.5 bg-green-500/20 border border-green-500/40 text-emerald-600 dark:text-emerald-400 rounded-xl text-sm transition-all">
                <CheckCircle className="w-4 h-4" /> Засчитать ({count(wordCount, WORDS)})
              </button>
            )}
          </>
        )}
      </div>

      {phase === 'done' && wordCount > 0 && (
        <div className="text-muted-foreground text-xs">
          Произнесено слов: {wordCount} {wordCount < 10 ? '— попробуй сказать больше!' : '— отлично!'}
        </div>
      )}
    </div>
  );
}
