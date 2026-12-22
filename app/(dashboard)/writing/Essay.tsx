'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, RefreshCw, PenLine } from 'lucide-react'
import { textTone } from '@/lib/utils'
import { LEVEL_COLORS, toLevel } from '@/lib/levels'
import { PageHero } from '@/components/ui/PageHero'
import { WritingFeedback, type FeedbackData } from '@/components/WritingFeedback'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { count, WORDS } from '@/lib/plural'
import { awardXP, XP_REWARDS } from '@/lib/xp'

const TOPICS: Record<string, string[]> = {
  A1: ['My family', 'My home', 'My daily routine', 'My favourite food', 'My weekend'],
  A2: ['My last holiday', 'My job', 'My city', 'A film I liked', 'My best friend'],
  B1: ['Technology in my life', 'The environment', 'Health and lifestyle', 'Travel experiences', 'Social media'],
  B2: ['Work-life balance', 'Education systems', 'Cultural differences', 'The future of AI', 'Urban vs rural life'],
  C1: ['Globalisation impacts', 'Ethical dilemmas in technology', 'The role of arts in society', 'Economic inequality', 'Climate change solutions'],
}

const MIN_WORDS: Record<string, number> = {
  A1: 100, A2: 200, B1: 300, B2: 300, C1: 300,
}

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1']


function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}


export function Essay() {
  const [level, setLevel] = useState('A1')
  const [topic, setTopic] = useState(TOPICS['A1'][0])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<FeedbackData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const words = wordCount(text)
  const minWords = MIN_WORDS[level]
  const enoughWords = words >= minWords

  async function handleCheck() {
    if (!enoughWords || loading) return
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      setResult(await postJSON<FeedbackData>('/api/ai/writing-check', { text, level, topic }))
      void awardXP(XP_REWARDS.WRITING_CHECK)
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setText('')
    setResult(null)
    setError(null)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <PageHero title="Практика письма" icon={PenLine} accent="#d946ef" motif="lines"
        subtitle="Выбери уровень и тему, напиши текст — AI проверит и даст рекомендации" />

      {!result && (
        <>
          {/* Level selector */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <label className="text-foreground text-sm font-semibold mb-3 block">Твой уровень</label>
            <div className="flex gap-2 flex-wrap">
              {LEVELS.map(l => (
                <button key={l} onClick={() => { setLevel(l); setTopic(TOPICS[l][0]) }}
                  className="px-4 py-2 rounded-xl text-sm font-semibold border transition-all"
                  style={level === l
                    ? { borderColor: LEVEL_COLORS[toLevel(l)], backgroundColor: `${LEVEL_COLORS[toLevel(l)]}20`, color: textTone(LEVEL_COLORS[toLevel(l)]) }
                    : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Topic selector */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <label className="text-foreground text-sm font-semibold mb-3 block">Тема</label>
            <div className="flex flex-col gap-2">
              {TOPICS[level].map(t => (
                <button key={t} onClick={() => setTopic(t)}
                  className={`text-left px-4 py-2.5 rounded-xl border text-sm transition-all ${topic === t ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:text-foreground hover:border-primary/40'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Editor */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <p className="text-muted-foreground text-xs">
                Тема: <span className="text-primary font-medium">{topic}</span>
                <span className="ml-3 text-muted-foreground">· Минимум {minWords} слов</span>
              </p>
            </div>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              maxLength={5000}
              aria-label="Текст сочинения"
              placeholder="Начни писать здесь..."
              rows={10}
              className="w-full bg-transparent text-foreground placeholder:text-muted-foreground px-5 py-3 resize-none outline-none text-sm leading-relaxed"
            />
            <div className="flex items-center justify-between px-5 py-3 border-t border-border">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${enoughWords ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                  {count(words, WORDS)}
                </span>
                {!enoughWords && (
                  <span className="text-xs text-muted-foreground">/ нужно {minWords}</span>
                )}
              </div>
              <button onClick={handleCheck} disabled={!enoughWords || loading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity">
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {loading ? 'Проверяю...' : 'Проверить текст'}
              </button>
            </div>
          </div>
        </>
      )}

      {error && (
        <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-2xl px-5 py-4 text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-lg">Результат · Тема: {topic} · {level}</h3>
              <button onClick={reset}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground text-sm transition-colors">
                <RefreshCw className="w-3.5 h-3.5" /> Написать снова
              </button>
            </div>
            <WritingFeedback data={result} originalText={text} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
