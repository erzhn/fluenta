'use client'
import { useState } from 'react'
import { COLLOCATIONS, COLLOCATION_CATEGORIES } from '@/lib/collocations-data'
import { Sparkles, Loader2, Volume2, Check, Plus, AlertTriangle } from 'lucide-react'
import { Chip, ChipRow } from '@/components/ui/Chip'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { useSavedWords } from '@/hooks/useSavedWords'
import { speak } from '@/lib/speech'

export default function CollocationsPage() {
  const [category, setCategory] = useState('Все')
  const [search, setSearch] = useState('')
  const savedWords = useSavedWords()
  const [showWrong, setShowWrong] = useState<Set<string>>(new Set())
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiTopic, setAiTopic] = useState('')
  const [aiResults, setAiResults] = useState<Array<{id:string,collocation:string,translation:string,example:string,category:string}>>([])

  async function generateCollocations() {
    const data = await generate<{collocations: typeof aiResults}>('collocations', aiTopic || (category !== 'Все' ? category : 'business'))
    if (data?.collocations) setAiResults(data.collocations.map((c,i) => ({...c, id:`ai-${i}`})))
  }

  const filtered = COLLOCATIONS.filter(c => {
    const matchSearch = c.collocation.toLowerCase().includes(search.toLowerCase()) ||
      c.translation.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'Все' || c.category === category
    return matchSearch && matchCat
  })

  return (
    <div className="max-w-5xl mx-auto pb-8">
      <PageHero title="Коллокации"
        subtitle={<>Слова, которые «ходят вместе» · {COLLOCATIONS.length} коллокаций · {COLLOCATIONS.filter(c => savedWords.has(c.collocation)).length} в словаре</>} />

      <input type="text" value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Поиск: make, decision, решение..."
        className="w-full bg-card rounded-xl px-4 py-3 text-foreground
          placeholder:text-muted-foreground outline-none focus:border-primary/50 transition-colors mb-4" />

      <div className="mb-6">
        <ChipRow label="Тема">
          {['Все', ...COLLOCATION_CATEGORIES].map(cat => (
            <Chip key={cat} active={category === cat} onClick={() => setCategory(cat)}>{cat}</Chip>
          ))}
        </ChipRow>
      </div>

      {/* AI блок */}
      <div className="mb-5 p-4 bg-tint-blue rounded-2xl">
        <p className="text-sm font-semibold text-primary mb-2 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5"/>AI коллокации по теме</p>
        <div className="flex gap-2">
          <input value={aiTopic} onChange={e=>setAiTopic(e.target.value)} placeholder="business, travel, health..."
            className="flex-1 bg-background rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none min-h-[44px]"/>
          <button onClick={generateCollocations} disabled={aiLoading}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white rounded-xl text-sm font-medium min-h-[44px]">
            {aiLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<Sparkles className="w-4 h-4"/>}
            {aiLoading?'...':'AI'}
          </button>
        </div>
        {aiResults.length>0&&<div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {aiResults.map(c=>(
            <div key={c.id} className="p-3 rounded-xl bg-tint-blue">
              <p className="text-foreground font-semibold text-sm">{c.collocation}</p>
              <p className="text-primary text-sm">{c.translation}</p>
              <p className="text-muted-foreground text-sm italic mt-1">&quot;{c.example}&quot;</p>
            </div>
          ))}
        </div>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map(col => (
          <div key={col.id}
            className={`rounded-2xl p-5 transition-all ${
              savedWords.has(col.collocation) ? 'bg-tint-green' : 'bg-card'
            }`}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm px-2 py-0.5 rounded-full bg-tint-blue text-primary font-mono font-bold">
                  {col.verb ?? col.adjective ?? '•'}
                </span>
                <span className="text-sm text-muted-foreground">{col.level}</span>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => void speak(col.collocation, { rate: 0.85 })}
                  aria-label={`Послушать: ${col.collocation}`}
                  className="w-7 h-7 rounded-lg bg-secondary hover:bg-secondary/70 flex items-center justify-center text-muted-foreground"><Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} /></button>
                <button onClick={() => void savedWords.toggle({ word: col.collocation, translation: col.translation, context: col.example })}
                  aria-label={savedWords.has(col.collocation) ? 'Убрать из словаря' : 'Добавить в словарь'}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                    savedWords.has(col.collocation) ? 'bg-tint-green text-success' : 'bg-secondary text-muted-foreground hover:text-foreground'
                  }`}>
                  {savedWords.has(col.collocation) ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Plus className="w-3.5 h-3.5" strokeWidth={2} />}
                </button>
              </div>
            </div>

            <p className="text-foreground text-lg font-bold mb-1">{col.collocation}</p>
            <p className="text-primary text-sm font-medium mb-2">{col.translation}</p>
            <p className="text-muted-foreground text-sm italic mb-3">&quot;{col.example}&quot;</p>

            {col.wrongExample && (
              <button onClick={() => setShowWrong(s => { const n = new Set(s); if (!n.delete(col.id)) n.add(col.id); return n })}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                {showWrong.has(col.id) ? (
                  <span className="text-destructive">{col.wrongExample}</span>
                ) : <span className="inline-flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} /> Показать частую ошибку</span>}
              </button>
            )}
          </div>
             ))}
      </div>
    </div>
  );
}
