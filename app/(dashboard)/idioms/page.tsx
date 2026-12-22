'use client'
import { useState } from 'react'
import { IDIOMS, IDIOM_CATEGORIES } from '@/lib/idioms-data'
import { Sparkles, Loader2, Check, Plus, Volume2, MessageSquare } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { useSavedWords } from '@/hooks/useSavedWords'
import { speak } from '@/lib/speech'

export default function IdiomsPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Все')
  const [flipped, setFlipped] = useState<Set<string>>(new Set())
  const savedWords = useSavedWords()
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiTopic, setAiTopic] = useState('')
  const [aiIdioms, setAiIdioms] = useState<Array<{idiom:string,meaning:string,example:string,level:string}>>([])
  async function generateIdioms() {
    const data = await generate<{idioms: typeof aiIdioms}>('idioms', aiTopic || 'emotions and feelings')
    if (data?.idioms) setAiIdioms(data.idioms)
  }

  const filtered = IDIOMS.filter(i => {
    const matchSearch = i.idiom.toLowerCase().includes(search.toLowerCase()) ||
      i.meaning.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'Все' || i.category === category
    return matchSearch && matchCat
  })

  function toggleFlip(id: string) {
    setFlipped(f => { const n = new Set(f); if (!n.delete(id)) n.add(id); return n })
  }

  return (
    <div className="max-w-5xl mx-auto pb-8">
      <PageHero
        title="Идиомы" icon={MessageSquare} accent="#f59e0b" motif="letters"
        subtitle={<>{IDIOMS.length} идиом · {IDIOMS.filter(i => savedWords.has(i.idiom)).length} в словаре</>}
      />

      <input type="text" value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Поиск идиомы..."
        className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-foreground
          placeholder:text-muted-foreground outline-none focus:border-primary/50 transition-colors mb-4" />

      <div className="flex gap-2 flex-wrap mb-6">
        {['Все', ...IDIOM_CATEGORIES].map(cat => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
              category === cat ? 'bg-primary-solid border-primary-solid text-white' : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}>
            {cat}
          </button>
        ))}
      </div>

      <div className="mb-5 p-4 bg-primary/5 border border-primary/20 rounded-2xl">
        <p className="text-xs font-semibold text-primary mb-2 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5"/>AI идиомы по теме</p>
        <div className="flex gap-2">
          <input value={aiTopic} onChange={e=>setAiTopic(e.target.value)} placeholder="time, money, success..."
            className="flex-1 bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none min-h-[44px]"/>
          <button onClick={generateIdioms} disabled={aiLoading}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white rounded-xl text-sm font-medium min-h-[44px]">
            {aiLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<Sparkles className="w-4 h-4"/>}AI
          </button>
        </div>
        {aiIdioms.length>0&&<div className="mt-3 space-y-2">
          {aiIdioms.map((item,i)=>(
            <div key={i} className="p-3 rounded-xl border border-primary/20 bg-primary/5">
              <div className="flex justify-between items-center">
                <p className="text-foreground font-semibold text-sm">&quot;{item.idiom}&quot;</p>
                <span className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">{item.level}</span>
              </div>
              <p className="text-primary text-xs mt-0.5">{item.meaning}</p>
              <p className="text-muted-foreground text-xs italic mt-1">{item.example}</p>
            </div>
          ))}
        </div>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(idiom => (
          <div key={idiom.id}
            className={`rounded-2xl border p-5 transition-all cursor-pointer ${
              savedWords.has(idiom.idiom)
                ? 'bg-green-500/5 border-green-500/15'
                : 'bg-card border-border hover:border-primary/40'
            }`}
            onClick={() => toggleFlip(idiom.id)}>

            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <span className="text-xs text-muted-foreground">{idiom.category} · {idiom.level}</span>
              </div>
              <button onClick={e => { e.stopPropagation(); void savedWords.toggle({ word: idiom.idiom, translation: idiom.meaning, context: idiom.example }) }}
                aria-label={savedWords.has(idiom.idiom) ? 'Убрать из словаря' : 'Добавить в словарь'}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                  savedWords.has(idiom.idiom) ? 'bg-green-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-secondary text-muted-foreground hover:text-foreground'
                }`}>
                {savedWords.has(idiom.idiom) ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Plus className="w-3.5 h-3.5" strokeWidth={2} />}
              </button>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <p className="text-foreground font-bold text-base">{idiom.idiom}</p>
              <button onClick={e => { e.stopPropagation(); void speak(idiom.idiom, { rate: 0.85 }) }}
                aria-label={`Послушать: ${idiom.idiom}`}
                className="text-muted-foreground hover:text-foreground transition-colors"><Volume2 className="w-4 h-4" strokeWidth={1.75} /></button>
            </div>

            {flipped.has(idiom.id) ? (
              <div>
                <p className="text-primary font-medium text-sm mb-2">{idiom.meaning}</p>
                <p className="text-muted-foreground text-sm italic">&ldquo;{idiom.example}&rdquo;</p>
              </div>
            ) : (
              <button className="text-muted-foreground text-xs">Показать значение</button>
            )}
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            Ничего не найдено
             </div>
        )}
      </div>
    </div>
  );
}
