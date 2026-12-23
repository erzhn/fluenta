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
    const data = await collocations.generate<{ collocations: { collocation: string }[] }>('collocations', word.word, 'B1')
    if (data) setCollocationList(data.collocations.map((c) => c.collocation))
  }

  return (
    <div className="relative h-80" style={{ perspective: '1000px' }}>
      <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}
        initial={false} animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.4 }}>
        {/* Слово */}
        <div inert={flipped} onClick={onFlip}
          className="absolute inset-0 cursor-pointer bg-tint-blue text-on-blue rounded-3xl flex flex-col items-center justify-center px-6 text-center"
          style={{ backfaceVisibility: 'hidden' }}>
          <button onClick={(e) => { e.stopPropagation(); void listen() }} aria-label={speaking ? 'Остановить' : 'Послушать'}
            className="absolute top-3 right-3 flex items-center justify-center rounded-xl">
            {speaking ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
          <p className="text-foreground text-4xl font-bold break-words max-w-full"><span className="marked">{word.word}</span></p>
          {word.partOfSpeech && <p className="mt-2">{word.partOfSpeech}</p>}
        </div>

        {/* Перевод */}
        <div inert={!flipped}
          className="absolute inset-0 bg-tint-blue text-on-blue rounded-3xl overflow-y-auto p-6 text-center space-y-2.5"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
          <p className="text-foreground text-2xl font-bold">{word.translation}</p>
          {word.definition && <p className="text-sm">{word.definition}</p>}
          <p className="text-foreground">{word.example}</p>
          <p className="text-sm">{word.exampleTranslation}</p>
          {(word.synonyms?.length || word.antonym) && (
            <div className="flex flex-wrap gap-1.5 justify-center">
              {word.synonyms?.map((s) => <Tag key={s}>= {s}</Tag>)}
              {word.antonym && <Tag>↔ {word.antonym}</Tag>}
            </div>
          )}
          {exampleList.map((example) => <p key={example} className="text-sm">{example}</p>)}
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
  return <span className="text-sm bg-background text-foreground px-2.5 py-0.5 rounded-lg">{children}</span>
}

function AIButton({ icon, loading, onClick, children }: {
  icon: ReactNode; loading: boolean; onClick: () => void; children: ReactNode
}) {
  return (
    <button onClick={onClick} disabled={loading}
      className="flex items-center gap-1.5 py-1 text-sm font-medium text-foreground underline underline-offset-4 disabled:opacity-50">
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : icon}{children}
    </button>
  )
}
