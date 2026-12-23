'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PenLine, Send, RefreshCw } from 'lucide-react'
import { useProfile } from '@/components/ProfileProvider'
import { PageHero } from '@/components/ui/PageHero'
import { toast } from '@/components/ui/Toast'
import { WritingFeedback, type FeedbackData } from '@/components/WritingFeedback'
import { useDraft } from '@/hooks/useDraft'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { toLevel, type Level } from '@/lib/levels'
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

const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1']

interface Draft { level: Level; topic: string; text: string }

const newDraft = (level: Level): Draft => ({ level, topic: TOPICS[level][0], text: '' })

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

export function Essay() {
  const { profile } = useProfile()
  const [draft, setDraft] = useDraft('essay', () => newDraft(toLevel(profile?.cefr_level)))
  const { level, topic, text } = draft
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

  /** Закрывает разбор. Текст остаётся, чтобы его можно было исправить и проверить ещё раз. */
  function edit() {
    setResult(null)
    setError(null)
  }

  function clear() {
    const previous = draft
    setDraft({ ...draft, text: '' })
    edit()
    toast('Текст удалён', 'info', { label: 'Вернуть', onClick: () => setDraft(previous) })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <PageHero title="Практика письма"
        subtitle="Выбери уровень и тему, напиши текст — AI проверит и даст рекомендации" />

      {!result && (
        <>
          {/* Level selector */}
          <div className="bg-card rounded-3xl p-5">
            <label className="text-foreground text-sm font-semibold mb-3 block">Твой уровень</label>
            <div className="flex gap-2 flex-wrap">
              {LEVELS.map(l => (
                <button key={l} onClick={() => { setDraft({ ...draft, level: l, topic: TOPICS[l][0] }) }}
                  aria-pressed={level === l}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${level === l ? 'bg-primary-solid text-white' : 'bg-background text-muted-foreground hover:text-foreground'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Topic selector */}
          <div className="bg-card rounded-3xl p-5">
            <label className="text-foreground text-sm font-semibold mb-3 block">Тема</label>
            <div className="flex flex-col gap-2">
              {TOPICS[level].map(t => (
                <button key={t} onClick={() => setDraft({ ...draft, topic: t })} aria-pressed={topic === t}
                  className={`text-left px-4 py-2.5 rounded-xl text-sm transition-all ${topic === t ? 'bg-primary-solid text-white' : 'text-muted-foreground hover:text-foreground bg-secondary'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Editor */}
          <div className="bg-card rounded-3xl overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <p className="text-muted-foreground text-sm">
                Тема: <span className="text-primary font-medium">{topic}</span>
                <span className="ml-3 text-muted-foreground">· Минимум {minWords} слов</span>
              </p>
            </div>
            <textarea
              value={text}
              onChange={e => setDraft({ ...draft, text: e.target.value })}
              maxLength={5000}
              aria-label="Текст сочинения"
              placeholder="Начни писать здесь..."
              rows={10}
              className="w-full bg-transparent text-foreground placeholder:text-muted-foreground px-5 py-3 resize-none outline-none text-sm leading-relaxed"
            />
            <div className="flex items-center justify-between px-5 py-3 border-t border-border">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${enoughWords ? 'text-success' : 'text-muted-foreground'}`}>
                  {count(words, WORDS)}
                </span>
                {!enoughWords && (
                  <span className="text-sm text-muted-foreground">/ нужно {minWords}</span>
                )}
              </div>
              <button onClick={handleCheck} disabled={!enoughWords || loading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-solid text-white text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity">
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {loading ? 'Проверяю...' : 'Проверить текст'}
              </button>
            </div>
          </div>
        </>
      )}

      {error && (
        <div role="alert" className="bg-tint-coral rounded-2xl px-5 py-4 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-foreground font-bold text-lg">Результат · Тема: {topic} · {level}</h3>
              <div className="flex flex-wrap gap-2">
                <button onClick={edit}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-solid text-white text-sm font-semibold hover:opacity-90 transition-opacity">
                  <PenLine className="w-3.5 h-3.5" /> Исправить текст
                </button>
                <button onClick={clear}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary text-muted-foreground hover:text-foreground text-sm transition-colors">
                  <RefreshCw className="w-3.5 h-3.5" /> Новое сочинение
                </button>
              </div>
            </div>
            <WritingFeedback data={result} originalText={text} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
