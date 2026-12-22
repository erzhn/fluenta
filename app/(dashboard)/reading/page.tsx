'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, Plus, X, Check, RefreshCw, Sparkles, FileText } from 'lucide-react'
import { textTone } from '@/lib/utils'
import { LEVEL_COLORS, toLevel } from '@/lib/levels'
import { PageHero } from '@/components/ui/PageHero'
import { speak, stopSpeaking } from '@/lib/speech'
import { getReadingTexts, type ReadingText } from '@/lib/reading-data'
import { toast } from '@/components/ui/Toast'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import { useSavedWords } from '@/hooks/useSavedWords'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { count, WORDS } from '@/lib/plural'

interface VocabItem {
  word: string
  translation: string
}

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1']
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
        onKeyDown={(e) => { if (e.key === 'Enter') onWordClick(p.vocab!) }}
        className="border-b-2 border-dotted border-primary cursor-pointer hover:bg-primary/10 rounded px-0.5 transition-colors text-primary">
        {p.text}
      </span>
    ) : (
      <span key={i}>{p.text}</span>
    )
  )
}

export default function ReadingPage() {
  const [activeLevel, setActiveLevel] = useState('A1')
  const [entry, setEntry] = useState<ReadingText>(() => getReadingTexts('A1', 1)[0])
  const [popup, setPopup] = useState<VocabItem | null>(null)
  const savedWords = useSavedWords()
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [generatingAI, setGeneratingAI] = useState(false)
  const [selectedTopic, setSelectedTopic] = useState(READING_TOPICS[0])

  const color = LEVEL_COLORS[toLevel(activeLevel)]

  function selectLevel(level: string) {
    stopSpeaking()
    setActiveLevel(level)
    setEntry(getReadingTexts(level, 1)[0])
    setPopup(null)
    setAnswers({})
    setChecked(false)
    setSpeaking(false)
  }

  function nextText() {
    stopSpeaking()
    setEntry(getReadingTexts(activeLevel, 1)[0])
    setPopup(null)
    setAnswers({})
    setChecked(false)
    setSpeaking(false)
  }

  function handleWordClick(vocab: VocabItem) {
    setPopup(vocab)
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
    setGeneratingAI(true)
    try {
      const data = await postJSON<Omit<ReadingText, 'id' | 'level'>>('/api/ai/generate-reading', { level: activeLevel, topic: selectedTopic })
      if (data.title && data.text) {
        stopSpeaking()
        const vocab: Record<string, string> = data.vocabulary ?? {}
        setEntry({
          id: `ai-${Date.now()}`,
          level: activeLevel as 'A1' | 'A2' | 'B1' | 'B2' | 'C1',
          title: data.title,
          text: data.text,
          highlightWords: data.highlightWords ?? Object.keys(vocab),
          vocabulary: vocab,
          questions: data.questions ?? [],
        })
        setPopup(null)
        setAnswers({})
        setChecked(false)
        setSpeaking(false)
      }
    } catch (error) {
      toast(apiErrorMessage(error), 'error')
    } finally {
      setGeneratingAI(false)
    }
  }

  const allAnswered = entry.questions.every((_, i) => answers[i] !== undefined)
  const savedInText = Object.keys(entry.vocabulary).filter(savedWords.has).length
  const correctCount = entry.questions.filter((q, i) => answers[i] === q.answer).length

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <PageHero
        title="Чтение" icon={FileText} accent="#22c55e" motif="lines"
        subtitle="Читай, учи слова, отвечай на вопросы"
      />

      {/* Topic chips */}
      <div className="flex flex-wrap gap-2">
        {READING_TOPICS.map(t => (
          <button key={t} onClick={() => setSelectedTopic(t)}
            className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              selectedTopic === t ? 'bg-primary text-white border-primary' : 'border-border text-muted-foreground hover:border-primary/40'
            }`}>{t}</button>
        ))}
      </div>

      {/* Level tabs */}
      <div className="flex gap-2 flex-wrap">
        {LEVELS.map(l => (
          <button key={l} onClick={() => selectLevel(l)}
            className="px-4 py-2 rounded-xl text-sm font-semibold border transition-all"
            style={activeLevel === l
              ? { borderColor: LEVEL_COLORS[toLevel(l)], backgroundColor: `${LEVEL_COLORS[toLevel(l)]}20`, color: textTone(LEVEL_COLORS[toLevel(l)]) }
              : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
            {l}
          </button>
        ))}
      </div>

      {generatingAI ? <SkeletonCard /> : (
      <AnimatePresence mode="wait">
        <motion.div key={entry.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-4">
          {/* Article */}
          <div className="bg-card border border-border rounded-2xl p-6 relative overflow-hidden">
            <div className="flex items-start justify-between mb-4 gap-3 flex-wrap">
              <div className="min-w-0">
                <h2 className="text-foreground font-bold text-xl break-words">{entry.title}</h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-lg mt-1 inline-block"
                  style={{ backgroundColor: `${color}20`, color: textTone(color) }}>
                  {entry.level}
                </span>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button onClick={nextText}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground text-sm transition-colors">
                  <RefreshCw className="w-3.5 h-3.5" /> Другой текст
                </button>
                <button onClick={handleListen}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground text-sm transition-colors">
                  <Volume2 className="w-3.5 h-3.5" />
                  {speaking ? 'Стоп' : 'Слушать'}
                </button>
                <button onClick={generateAI} disabled={generatingAI}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/15 border border-primary/30 text-primary hover:text-foreground text-sm transition-colors disabled:opacity-50">
                  <Sparkles className="w-3.5 h-3.5" /> {generatingAI ? 'AI...' : 'AI текст'}
                </button>
              </div>
            </div>

            {/* Word popup */}
            <AnimatePresence>
              {popup && (
                <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute top-16 right-6 bg-card border border-primary/40 rounded-xl px-4 py-3 shadow-2xl z-20 min-w-[200px]">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-foreground font-semibold">{popup.word}</span>
                    <button onClick={() => setPopup(null)} aria-label="Закрыть перевод"><X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" /></button>
                  </div>
                  <p className="text-muted-foreground text-sm mb-3">{popup.translation}</p>
                  {savedWords.has(popup.word) ? (
                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                      <Check className="w-3.5 h-3.5" /> Добавлено в словарь
                    </div>
                  ) : (
                    <button onClick={() => handleAddToVocab(popup)}
                      className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary transition-colors">
                      <Plus className="w-3.5 h-3.5" /> В словарь
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Text */}
            <p className="text-foreground leading-relaxed text-base break-words [overflow-wrap:anywhere] whitespace-pre-line">
              {renderText(entry.text, entry.vocabulary, handleWordClick)}
            </p>

            {/* Vocab legend */}
            {Object.keys(entry.vocabulary).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(entry.vocabulary).map(([word, translation]) => (
                  <button key={word}
                    onClick={() => handleWordClick({ word, translation })}
                    className="text-xs px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary cursor-pointer hover:bg-primary/20 transition-colors">
                    {word}
                    {savedWords.has(word) && <Check className="w-2.5 h-2.5 inline ml-1 text-emerald-600 dark:text-emerald-400" />}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-3">Кликни на подсвеченное слово → перевод + добавить в словарь</p>
          </div>

          {/* Questions */}
          {entry.questions.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h3 className="text-foreground font-semibold">Вопросы к тексту</h3>
              {entry.questions.map((q, qi) => (
                <div key={qi}>
                  <p className="text-muted-foreground text-sm mb-2 break-words">{qi + 1}. {q.question}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map(opt => {
                      let cls = 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                      if (checked) {
                        if (opt === q.answer) cls = 'border-[#10b981] bg-[#10b981]/15 text-emerald-600 dark:text-emerald-400'
                        else if (opt === answers[qi]) cls = 'border-[#ef4444] bg-[#ef4444]/15 text-red-600 dark:text-red-400'
                        else cls = 'border-border bg-muted text-muted-foreground'
                      } else if (answers[qi] === opt) {
                        cls = 'border-primary bg-primary/15 text-foreground'
                      }
                      return (
                        <button key={opt} disabled={checked}
                          onClick={() => setAnswers(a => ({ ...a, [qi]: opt }))}
                          className={`text-left px-3 py-2 rounded-xl border text-sm transition-all break-words ${cls}`}>
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}

              {!checked ? (
                <button disabled={!allAnswered} onClick={() => { setChecked(true); awardXP(XP_REWARDS.FLASHCARD_SESSION).catch(() => {}) }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity">
                  Проверить ответы
                </button>
              ) : (
                <div className="space-y-3">
                  <div className={`px-4 py-3 rounded-xl text-sm font-semibold text-center ${correctCount === entry.questions.length ? 'bg-[#10b981]/10 text-emerald-600 dark:text-emerald-400 border border-[#10b981]/20' : 'bg-[#f59e0b]/10 text-amber-600 dark:text-amber-400 border border-[#f59e0b]/20'}`}>
                    {correctCount === entry.questions.length ? 'Все ответы правильные!' : `${correctCount} из ${entry.questions.length} правильно`}
                  </div>
                  {savedInText > 0 && (
                    <p className="flex items-center gap-2 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-foreground">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />В словаре: {count(savedInText, WORDS)} из текста
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      )}
    </div>
  );
}