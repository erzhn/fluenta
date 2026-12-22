'use client'
import { useState } from 'react'
import { MINI_STORIES, MiniStory } from '@/lib/mini-stories-data'
import { Sparkles, Loader2, Volume2, BookOpen, HelpCircle, ChevronUp, ChevronDown, Check, Plus } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { toast } from '@/components/ui/Toast'
import { count, WORDS } from '@/lib/plural'
import { speak, stopSpeaking } from '@/lib/speech'
import { addWords } from '@/lib/user-words'
import { awardXP, XP_REWARDS } from '@/lib/xp'

export default function MiniStoriesPage() {
  const [level, setLevel] = useState('A1')
  const [selected, setSelected] = useState<MiniStory | null>(null)
  const [showVocab, setShowVocab] = useState(false)
  const [showQuestions, setShowQuestions] = useState(false)
  const [answers, setAnswers] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [added, setAdded] = useState(false)
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiStory, setAiStory] = useState<{title:string,content:string,vocabulary:{word:string,meaning:string}[]}|null>(null)
  const STORY_TOPICS = ['a surprise birthday', 'a missed train', 'a new neighbour', 'lost in the city', 'a job interview', 'a rainy day', 'cooking disaster', 'a chance encounter']
  async function generateStory() {
    const topic = STORY_TOPICS[Math.floor(Math.random() * STORY_TOPICS.length)]
    const data = await generate<typeof aiStory>('mini_story', `${topic}, level ${level}`, level)
    setAiStory(data)
  }

  const filtered = MINI_STORIES.filter(s => s.level === level)

  // Split on **bold** markers and render as React nodes (auto-escaped, no innerHTML).
  function renderText(text: string) {
    return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
      i % 2 === 1
        ? <strong key={i} className="text-primary font-semibold">{part}</strong>
        : part
    )
  }

  async function handleAddWords() {
    if (!selected) return
    try {
      const saved = await addWords(selected.vocabWords)
      setAdded(true)
      toast(saved ? `Добавлено: ${count(saved, WORDS)}` : 'Эти слова уже в словаре', 'success')
    } catch (error) {
      console.error('[stories]', error)
      toast('Не удалось сохранить слова. Попробуй ещё раз.', 'error')
    }
  }

  function close() {
    stopSpeaking()
    setSelected(null); setShowVocab(false); setShowQuestions(false); setChecked(false); setAnswers([]); setAdded(false)
  }

  if (selected) return (
    <div className="max-w-3xl mx-auto pb-8">
      <button onClick={close}
        className="text-muted-foreground hover:text-foreground text-sm mb-6 flex items-center gap-2 transition-colors">
        ← Все истории
      </button>

      <div className="flex items-center gap-3 mb-2">
        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{selected.level}</span>
        <span className="text-muted-foreground text-xs">{selected.topic}</span>
      </div>
      <h1 className="text-2xl font-bold text-foreground mb-6">{selected.title}</h1>

      {/* Текст истории */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-4">
        <div className="flex justify-end mb-4">
          <button onClick={() => void speak(selected.text.replace(/\*\*/g, ''), { rate: 0.85 })}
            className="inline-flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/70 text-muted-foreground text-sm rounded-xl border border-border transition-colors">
            <Volume2 className="w-4 h-4" strokeWidth={1.75} /> Прослушать
          </button>
        </div>
        <p className="text-foreground text-lg leading-8">{renderText(selected.text)}</p>
      </div>

      {/* Словарь */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-4">
        <button onClick={() => setShowVocab(!showVocab)}
          className="w-full flex items-center justify-between text-foreground font-semibold">
          <span className="inline-flex items-center gap-2"><BookOpen className="w-4 h-4" strokeWidth={1.75} /> Словарь ({selected.vocabWords.length})</span>
          {showVocab ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </button>
        {showVocab && (
          <>
            <div className="mt-4 space-y-2">
              {selected.vocabWords.map((w, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <span className="text-primary font-semibold">{w.word}</span>
                  <span className="text-muted-foreground text-sm">{w.translation}</span>
                </div>
              ))}
            </div>
            <button onClick={() => void handleAddWords()} disabled={added}
              className={`w-full mt-4 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                added
                  ? 'bg-green-500/10 border-green-500/20 text-emerald-600 dark:text-emerald-400'
                  : 'bg-primary/10 border-primary/20 text-primary hover:bg-primary/20'
              }`}>
              <span className="inline-flex items-center justify-center gap-1.5">{added ? <><Check className="w-4 h-4" strokeWidth={2.5} /> Слова в словаре</> : <><Plus className="w-4 h-4" strokeWidth={2} /> Добавить все слова в повторение (SR)</>}</span>
            </button>
          </>
        )}
      </div>

      {/* Вопросы */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <button onClick={() => setShowQuestions(!showQuestions)}
          className="w-full flex items-center justify-between text-foreground font-semibold">
          <span className="inline-flex items-center gap-2"><HelpCircle className="w-4 h-4" strokeWidth={1.75} /> Вопросы к тексту</span>
          {showQuestions ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </button>
        {showQuestions && (
          <div className="mt-4 space-y-4">
            {selected.questions.map((q, i) => (
              <div key={i}>
                <p className="text-foreground text-sm font-medium mb-2">{i + 1}. {q.q}</p>
                {!checked ? (
                  <input type="text"
                    value={answers[i] ?? ''}
                    onChange={e => {
                      const n = [...answers]; n[i] = e.target.value; setAnswers(n)
                    }}
                    placeholder="Твой ответ..."
                    className="w-full bg-secondary border border-border rounded-xl px-3 py-2
                      text-foreground text-sm placeholder:text-muted-foreground outline-none focus:border-primary/50" />
                ) : (
                  <div className="text-sm bg-primary/5 rounded-xl px-3 py-2 border border-primary/20 space-y-1">
                    {answers[i]?.trim() && <p className="text-muted-foreground">Твой ответ: <span className="text-foreground">{answers[i]}</span></p>}
                    <p className="text-muted-foreground">Пример ответа: <span className="text-primary font-medium">{q.a}</span></p>
                  </div>
                )}
              </div>
            ))}
            {!checked && (
              <button onClick={() => { setChecked(true); awardXP(XP_REWARDS.FLASHCARD_SESSION).catch(() => {}) }}
                className="w-full py-3 bg-primary-solid hover:opacity-90 text-white font-medium rounded-xl transition-colors">
                Показать ответы
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto pb-8">
      <PageHero title="Мини-истории" icon={BookOpen} accent="#f59e0b" motif="lines"
        subtitle="Читай историю · учи слова · отвечай на вопросы" />

      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {['A1','A2','B1','B2','C1'].map(l => (
          <button key={l} onClick={() => setLevel(l)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
              level === l ? 'bg-primary-solid border-primary-solid text-white' : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}>{l}</button>
        ))}
        <button onClick={generateStory} disabled={aiLoading}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary rounded-xl text-sm font-medium min-h-[44px] disabled:opacity-50">
          {aiLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<Sparkles className="w-4 h-4"/>}
          {aiLoading?'Генерирую...':'AI история'}
        </button>
      </div>

      <div className="grid gap-4">
        {filtered.map(story => (
          <button key={story.id} onClick={() => setSelected(story)}
            className="w-full text-left bg-card border border-border hover:border-primary/40
              rounded-2xl p-5 transition-all group">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{story.level}</span>
              <span className="text-muted-foreground text-xs">{story.topic}</span>
              <span className="text-muted-foreground text-xs">· {count(story.vocabWords.length, WORDS)}</span>
            </div>
            <p className="text-foreground font-semibold group-hover:text-primary transition-colors">{story.title}</p>
            <p className="text-muted-foreground text-sm mt-1 line-clamp-2">
              {story.text.replace(/\*\*/g, '').slice(0, 120)}...
            </p>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="text-muted-foreground text-center py-12">Историй для уровня {level} пока нет</p>
        )}
      </div>

      {aiStory&&(
        <div className="mt-4 p-5 rounded-2xl border border-primary/20 bg-primary/5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary"/>
            <h3 className="text-foreground font-semibold">{aiStory.title}</h3>
            <span className="ml-auto text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">AI</span>
          </div>
          <p className="text-muted-foreground text-sm leading-relaxed mb-3">{aiStory.content}</p>
          {aiStory.vocabulary?.length>0&&(
            <div className="flex flex-wrap gap-2">
              {aiStory.vocabulary.map((v,i)=>(
                <span key={i} className="px-2 py-1 bg-primary/10 text-primary rounded-lg text-xs"><b>{v.word}</b> — {v.meaning}</span>
              ))}
            </div>
          )}
          <button onClick={()=>setAiStory(null)} className="mt-3 text-xs text-muted-foreground hover:text-foreground">Закрыть</button>
        </div>
      )}
    </div>
  );
}
