'use client'
import { useState, useMemo } from 'react'
import { PHRASAL_VERBS_DATA, searchPhrasalVerbs, getAllPhrasalVerbs } from '@/lib/phrasal-verbs-data'
import { useSavedWords } from '@/hooks/useSavedWords'
import { count, plural } from '@/lib/plural'
import { Sparkles, Loader2, Home, Users, Briefcase, Plane, Heart, BookOpen, Check, Search, X, type LucideIcon } from 'lucide-react'
import { Chip, ChipRow } from '@/components/ui/Chip'
import { SaveWordButton } from '@/components/vocabulary/SaveWordButton'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  daily: Home,
  social: Users,
  work: Briefcase,
  travel: Plane,
  emotions: Heart,
}

export default function PhrasalVerbsPage() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const savedWords = useSavedWords()
  const [expandedVerb, setExpandedVerb] = useState<string | null>(null)
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiTopic, setAiTopic] = useState('')
  const [aiVerbs, setAiVerbs] = useState<Array<{verb:string,meaning:string,example:string}>>([])
  async function generateVerbs() {
    const data = await generate<{verbs: typeof aiVerbs}>('phrasal_verbs', aiTopic || 'daily life')
    if (data?.verbs) setAiVerbs(data.verbs)
  }

  const displayedVerbs = useMemo(() => {
    if (search.trim()) return searchPhrasalVerbs(search)
    if (activeCategory === 'all') return getAllPhrasalVerbs()
    return PHRASAL_VERBS_DATA.find(c => c.id === activeCategory)?.verbs ?? []
  }, [search, activeCategory])

  const total = getAllPhrasalVerbs().length
  const saved = getAllPhrasalVerbs().filter(v => savedWords.has(v.verb)).length

  return (
    <div className="max-w-6xl mx-auto pb-8">
      {/* Header */}
      <PageHero title="Фразовые глаголы"
        subtitle={<>{total} фразовых глаголов в {count(PHRASAL_VERBS_DATA.length, ['теме', 'темах', 'темах'])}</>} />

      {/* Stats bar */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-2 pr-4">
          <Check className="w-4 h-4 text-success" strokeWidth={2.5} />
          <div>
            <p className="text-foreground font-semibold text-sm">{saved}</p>
            <p className="text-muted-foreground text-sm">В словаре</p>
          </div>
        </div>
        <div className="flex items-center gap-2 pr-4">
          <BookOpen className="w-4 h-4 text-primary" strokeWidth={1.75} />
          <div>
            <p className="text-foreground font-semibold text-sm">{total - saved}</p>
            <p className="text-muted-foreground text-sm">Осталось</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Поиск фразовых глаголов"
          placeholder="Поиск: turn on, включать, lights..."
          className="w-full bg-card rounded-xl pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground outline-none transition-colors text-sm"
        />
        {search && (
          <button onClick={() => setSearch('')} aria-label="Очистить поиск"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category tabs */}
      {!search && (
        <div className="mb-6">
          <ChipRow label="Тема">
            <Chip active={activeCategory === 'all'} onClick={() => setActiveCategory('all')}>Все</Chip>
            {PHRASAL_VERBS_DATA.map((cat) => (
              <Chip key={cat.id} active={activeCategory === cat.id} onClick={() => setActiveCategory(cat.id)}>{cat.title}</Chip>
            ))}
          </ChipRow>
        </div>
      )}

      {/* Category description */}
      {!search && activeCategory !== 'all' && (
        <div className="mb-5 px-4 py-3 bg-tint-blue rounded-xl">
          <p className="text-primary text-sm inline-flex items-center gap-1.5">
            {(() => { const Icon = CATEGORY_ICONS[activeCategory]; return Icon ? <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} /> : null })()}
            {PHRASAL_VERBS_DATA.find(c => c.id === activeCategory)?.description}
          </p>
        </div>
      )}

      {/* Search results count */}
      {search && (
        <p className="text-muted-foreground text-sm mb-4">
          Найдено: {displayedVerbs.length}{' '}
          {plural(displayedVerbs.length, ['глагол', 'глагола', 'глаголов'])}
        </p>
      )}

      <div className="mb-4 p-4 bg-tint-blue rounded-2xl">
        <p className="text-sm font-semibold text-primary mb-2 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5"/>AI фразовые глаголы</p>
        <div className="flex gap-2">
          <input value={aiTopic} onChange={e=>setAiTopic(e.target.value)} aria-label="Тема для AI" placeholder="work, travel, relationships..."
            className="flex-1 bg-background rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none min-h-[44px]"/>
          <button onClick={generateVerbs} disabled={aiLoading}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white rounded-xl text-sm font-medium min-h-[44px]">
            {aiLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<Sparkles className="w-4 h-4"/>}AI
          </button>
        </div>
        {aiVerbs.length>0&&<div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {aiVerbs.map((v,i)=>(
            <div key={i} className="flex items-start justify-between gap-3 p-3 rounded-xl bg-background">
              <div className="min-w-0 break-words">
                <p lang="en" className="text-foreground font-bold text-sm">{v.verb}</p>
                <p className="text-primary text-sm">{v.meaning}</p>
                <p lang="en" className="text-muted-foreground text-sm italic mt-1">&quot;{v.example}&quot;</p>
              </div>
              <SaveWordButton word={v.verb} saved={savedWords.has(v.verb)}
                onToggle={() => void savedWords.toggle({ word: v.verb, translation: v.meaning, context: v.example })} />
            </div>
          ))}
        </div>}
      </div>

      {/* Verb cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
        {displayedVerbs.map(verb => {
          const isLearned = savedWords.has(verb.verb)
          const isExpanded = expandedVerb === verb.id

          return (
            <div key={verb.id} className="relative border-t border-border py-5">
              <SaveWordButton word={verb.verb} saved={isLearned} className="absolute top-4 right-0 z-10"
                onToggle={() => void savedWords.toggle({ word: verb.verb, translation: verb.translation, context: verb.examples[0] })} />

              <div className="pr-14">
                <p className="text-lg font-semibold mb-1"><span lang="en" className={isLearned ? 'marked' : ''}>{verb.verb}</span></p>
                <p className="text-muted-foreground">{verb.translation}</p>
              </div>

              {isExpanded && (
                <div className="mt-3 space-y-2">
                  {verb.examples.map((ex, i) => (
                    <p key={i} lang="en" className="text-muted-foreground text-sm italic">«{ex}»</p>
                  ))}
                </div>
              )}

              {/* Нажатие ловит вся карточка, а с клавиатуры доступна сама кнопка. */}
              <button onClick={() => setExpandedVerb(isExpanded ? null : verb.id)} aria-expanded={isExpanded}
                className="text-muted-foreground text-sm text-left after:absolute after:inset-0">
                {isExpanded ? 'Скрыть примеры' : `Показать ${count(verb.examples.length, ['пример', 'примера', 'примеров'])}`}
                <span className="sr-only">: {verb.verb}</span>
              </button>
            </div>
          )
        })}
      </div>

      {displayedVerbs.length === 0 && (
        <div className="text-center py-16">
          <Search className="w-10 h-10 mx-auto mb-4 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-foreground font-medium mb-2">Ничего не найдено</p>
          <p className="text-muted-foreground text-sm">Попробуй другой запрос</p>
        </div>
      )}
    </div>
  );
}
