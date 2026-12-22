'use client'

import { useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Link2, Loader2, Sparkles, Volume2, VolumeX } from 'lucide-react'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { speak, stopSpeaking } from '@/lib/speech'
import type { VocabWord } from '@/lib/vocabulary-data'

/** Двусторонняя карточка слова из встроенного словаря. Передавай key={word.id}. */
export function WordCard({ word, flipped, onFlip }: { word: VocabWord; flipped: boolean; onFlip: () => void }) {
  const [speaking, setSpeaking] = useState(false)
  const examples = useAIGenerate()
  const collocations = useAIGenerate()
  const [exampleList, setExampleList] = useState<string[]>([])
  const [collocationList, setCollocationList] = useState<string[]>([])

  async function listen() {
    if (speaking) { stopSpeaking(); setSpeaking(false); return }
    setSpeaking(true)
    await speak(word.word, { rate: 0.9 })
    setSpeaking(false)
  }

  async function loadExamples() {
    const data = await examples.generate<{ sentences: string[] }>('vocabulary_example', word.word, 'B1')
    if (data) setExampleList(data.sentences)
  }

  async function loadCollocations() {
    const data = await collocations.generate<{ collocations: string[] }>('collocations', word.word, 'B1')
    if (data) setCollocationList(data.collocations)
  }

  return (
    <div className="relative h-72" style={{ perspective: '1000px' }}>
      <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}
        initial={false} animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.4 }}>
        {/* Слово */}
        <div inert={flipped} onClick={onFlip}
          className="absolute inset-0 cursor-pointer bg-primary/10 border border-primary/30 rounded-2xl flex flex-col items-center justify-center gap-3 px-4 text-center"
          style={{ backfaceVisibility: 'hidden' }}>
          {word.partOfSpeech && <Tag>{word.partOfSpeech}</Tag>}
          <p className="text-foreground text-3xl font-bold">{word.word}</p>
          <button onClick={(e) => { e.stopPropagation(); void listen() }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/15 border border-primary/40 text-primary hover:bg-primary/25 font-semibold text-sm transition-colors">
            {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}{speaking ? 'Стоп' : 'Послушать'}
          </button>
          <button onClick={(e) => { e.stopPropagation(); onFlip() }} className="text-muted-foreground hover:text-foreground text-sm py-1">
            Показать перевод
          </button>
        </div>

        {/* Перевод */}
        <div inert={!flipped}
          className="absolute inset-0 bg-card border border-border rounded-2xl overflow-y-auto p-5 text-center space-y-2"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
          <p className="text-foreground text-2xl font-bold">{word.translation}</p>
          {word.definition && <p className="text-muted-foreground text-xs">{word.definition}</p>}
          <p className="text-foreground text-sm italic">«{word.example}»</p>
          <p className="text-muted-foreground text-xs">{word.exampleTranslation}</p>
          {(word.synonyms?.length || word.antonym) && (
            <div className="flex flex-wrap gap-1.5 justify-center">
              {word.synonyms?.map((s) => <Tag key={s}>= {s}</Tag>)}
              {word.antonym && <Tag>↔ {word.antonym}</Tag>}
            </div>
          )}
          {exampleList.map((example) => <p key={example} className="text-muted-foreground text-xs italic">«{example}»</p>)}
          {collocationList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-center">
              {collocationList.map((c) => <Tag key={c}>{c}</Tag>)}
            </div>
          )}
          <div className="flex justify-center gap-4 pt-1">
            {exampleList.length === 0 && (
              <AIButton icon={<Sparkles className="w-3.5 h-3.5" />} loading={examples.loading} onClick={loadExamples}>Ещё примеры</AIButton>
            )}
            {collocationList.length === 0 && (
              <AIButton icon={<Link2 className="w-3.5 h-3.5" />} loading={collocations.loading} onClick={loadCollocations}>Коллокации</AIButton>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function Tag({ children }: { children: ReactNode }) {
  return <span className="text-xs bg-secondary text-muted-foreground px-2.5 py-0.5 rounded-lg">{children}</span>
}

function AIButton({ icon, loading, onClick, children }: {
  icon: ReactNode; loading: boolean; onClick: () => void; children: ReactNode
}) {
  return (
    <button onClick={onClick} disabled={loading}
      className="flex items-center gap-1.5 py-1 text-xs font-medium text-primary hover:underline disabled:opacity-50">
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : icon}{children}
    </button>
  )
}
