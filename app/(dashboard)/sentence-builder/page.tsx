'use client'
import { useState } from 'react'
import { Sparkles, Loader2, CheckCircle2, Check, X, AlignLeft, RotateCcw } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import { useAIGenerate } from '@/hooks/useAIGenerate'

interface Sentence {
  words: string[]
  translation: string
  level: string
}

const SENTENCES: Sentence[] = [
  { words: ['I', 'am', 'a', 'student'], translation: 'Я студент', level: 'A1' },
  { words: ['She', 'likes', 'coffee'], translation: 'Она любит кофе', level: 'A1' },
  { words: ['We', 'live', 'in', 'a', 'big', 'city'], translation: 'Мы живём в большом городе', level: 'A1' },
  { words: ['He', 'plays', 'football', 'every', 'day'], translation: 'Он играет в футбол каждый день', level: 'A1' },
  { words: ['The', 'cat', 'is', 'on', 'the', 'table'], translation: 'Кошка на столе', level: 'A1' },
  { words: ['I', 'do', 'not', 'speak', 'French'], translation: 'Я не говорю по-французски', level: 'A1' },
  { words: ['What', 'is', 'your', 'name'], translation: 'Как тебя зовут?', level: 'A1' },
  { words: ['They', 'are', 'very', 'happy', 'today'], translation: 'Они очень счастливы сегодня', level: 'A1' },
  { words: ['I', 'have', 'been', 'waiting', 'for', 'an', 'hour'], translation: 'Я жду уже час', level: 'A2' },
  { words: ['She', 'has', 'never', 'visited', 'London'], translation: 'Она никогда не бывала в Лондоне', level: 'A2' },
  { words: ['Could', 'you', 'help', 'me', 'please'], translation: 'Не могли бы вы мне помочь?', level: 'A2' },
  { words: ['He', 'was', 'reading', 'when', 'I', 'arrived'], translation: 'Он читал, когда я пришёл', level: 'A2' },
  { words: ['I', 'would', 'like', 'to', 'order', 'a', 'coffee'], translation: 'Я хотел бы заказать кофе', level: 'A2' },
  { words: ['If', 'I', 'had', 'more', 'time', 'I', 'would', 'travel'], translation: 'Если бы у меня было больше времени, я бы путешествовал', level: 'B1' },
  { words: ['The', 'report', 'was', 'written', 'by', 'the', 'manager'], translation: 'Отчёт был написан менеджером', level: 'B1' },
  { words: ['Despite', 'the', 'rain', 'we', 'enjoyed', 'the', 'trip'], translation: 'Несмотря на дождь, мы получили удовольствие от поездки', level: 'B1' },
  { words: ['She', 'suggested', 'that', 'we', 'leave', 'early'], translation: 'Она предложила уйти пораньше', level: 'B1' },
  { words: ['Had', 'I', 'known', 'I', 'would', 'have', 'acted', 'differently'], translation: 'Знай я это, поступил бы иначе', level: 'B2' },
  { words: ['The', 'more', 'you', 'practice', 'the', 'better', 'you', 'become'], translation: 'Чем больше практикуешься, тем лучше становишься', level: 'B2' },
  { words: ['Not', 'only', 'did', 'he', 'win', 'but', 'he', 'broke', 'the', 'record'], translation: 'Он не только победил, но и побил рекорд', level: 'B2' },
  { words: ['Seldom', 'have', 'I', 'encountered', 'such', 'remarkable', 'talent'], translation: 'Редко я встречал такой замечательный талант', level: 'C1' },
  { words: ['Were', 'it', 'not', 'for', 'your', 'help', 'I', 'would', 'have', 'failed'], translation: 'Если бы не твоя помощь, я бы провалился', level: 'C1' },
]

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5)
}

type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'

const TOPICS = ['daily life', 'travel', 'technology', 'nature', 'work', 'hobbies', 'food', 'family']

function tiles(sentence?: Sentence) {
  return shuffle(sentence?.words ?? []).map((word, id) => ({ word, id }))
}

export default function SentenceBuilderPage() {
  const [level, setLevel] = useState<Level>('A1')
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiTopic, setAiTopic] = useState('')
  const [aiQueue, setAiQueue] = useState<Sentence[]>([])
  async function generateSentences() {
    const t = aiTopic.trim() || shuffle(TOPICS)[0]
    const data = await generate<{sentences:Sentence[]}>('sentences', t, level)
    if (data?.sentences?.length) {
      show(currentIdx, level, data.sentences.map(s => ({ ...s, level })))
    }
  }

  const [shuffledSentences] = useState(() => shuffle(SENTENCES))
  const [currentIdx, setCurrentIdx] = useState(0)
  const [available, setAvailable] = useState<{word: string; id: number}[]>(() => tiles(shuffledSentences.find(s => s.level === 'A1')))
  const [selected, setSelected] = useState<{word: string; id: number}[]>([])
  const [checked, setChecked] = useState<boolean | null>(null)
  const [score, setScore] = useState({ correct: 0, total: 0 })

  const levelSentences = shuffledSentences.filter(s => s.level === level)
  // Предложения от AI идут первыми, затем встроенные.
  const [fromAI, setFromAI] = useState<Sentence | null>(null)
  const current = fromAI ?? levelSentences[currentIdx % Math.max(levelSentences.length, 1)]

  function load(sentence: Sentence) {
    setAvailable(tiles(sentence))
    setSelected([])
    setChecked(null)
  }

  function selectWord(item: {word: string; id: number}) {
    if (checked !== null) return
    const sentence = [...selected, item]
    setAvailable(a => a.filter(w => w.id !== item.id))
    setSelected(sentence)
    // Последнее слово на месте: предложение собрано, проверяем сразу.
    if (available.length === 1) grade(sentence.map(w => w.word).join(' '))
  }

  function deselectWord(item: {word: string; id: number}) {
    if (checked !== null) return
    setSelected(s => s.filter(w => w.id !== item.id))
    setAvailable(a => [...a, item])
  }

  function grade(answer: string) {
    if (!current) return
    const correct = answer === current.words.join(' ')
    setChecked(correct)
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }))
    if (correct) awardXP(XP_REWARDS.EXERCISE_CORRECT, 1).catch(() => {})
  }

  function show(index: number, lv: Level, queue: Sentence[]) {
    const [ai, ...rest] = queue
    const own = shuffledSentences.filter(s => s.level === lv)
    const next = ai ?? own[index % own.length]
    setAiQueue(rest)
    setFromAI(ai ?? null)
    setCurrentIdx(index)
    load(next)
  }

  function handleNext() { show(currentIdx + 1, level, aiQueue) }

  if (!current) {
    return (
      <div className="max-w-3xl mx-auto text-center py-20 pb-8">
        <CheckCircle2 className="w-9 h-9 mx-auto mb-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
        <p className="text-foreground font-semibold mb-2">Все предложения для уровня {level} пройдены!</p>
        <button onClick={() => show(0, 'A1', [])}
          className="px-5 py-2.5 bg-primary-solid text-white rounded-xl text-sm font-medium mt-4">
          Начать заново
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto pb-8">
      <div className="flex items-start justify-between gap-3">
        <PageHero className="flex-1" title="Собери предложение" icon={AlignLeft} accent="#7c3aed" motif="grid"
          subtitle="Нажимай на слова в правильном порядке" />
        <div className="text-right shrink-0 mt-4">
          <p className="text-foreground font-semibold">{score.correct}/{score.total}</p>
          <p className="text-muted-foreground text-xs">правильно</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        {(['A1','A2','B1','B2','C1'] as Level[]).map(l => (
          <button key={l} onClick={() => { setLevel(l); show(0, l, []) }}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all border ${
              level === l ? 'bg-primary-solid border-primary-solid text-white' : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}>
            {l}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 mb-6">
        <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">Переведи на английский:</p>
        <p className="text-foreground text-xl font-semibold">{current.translation}</p>
      </div>

      <div className={`min-h-[72px] border-2 border-dashed rounded-2xl p-4 mb-4 flex flex-wrap gap-2 items-center transition-colors ${
        checked === null
          ? 'border-border bg-muted'
          : checked
          ? 'border-green-500/40 bg-green-500/5'
          : 'border-red-500/40 bg-red-500/5'
      }`}>
        {selected.length === 0 && (
          <p className="text-muted-foreground text-sm">Нажимай на слова снизу...</p>
        )}
        {selected.map(item => (
          <button key={item.id}
            onClick={() => deselectWord(item)}
            className="px-4 py-2 bg-primary/20 border border-primary/40 text-foreground
              rounded-xl text-sm font-medium hover:bg-primary/30 transition-all active:scale-95">
            {item.word}
          </button>
        ))}
      </div>

      {checked !== null && (
        <div role="status" className={`rounded-xl p-3 mb-4 text-center ${
          checked ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'
        }`}>
          {checked ? (
            <p className="text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-1.5"><Check className="w-4 h-4" strokeWidth={2.5} /> Правильно!</p>
          ) : (
            <>
              <p className="text-red-600 dark:text-red-400 font-semibold mb-1 inline-flex items-center gap-1.5"><X className="w-4 h-4" strokeWidth={2.5} /> Неправильно</p>
              <p className="text-muted-foreground text-sm">
                Правильно: <span className="text-foreground font-medium">{current.words.join(' ')}</span>
              </p>
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6 min-h-[48px]">
        {available.map(item => (
          <button key={item.id}
            onClick={() => selectWord(item)}
            className="px-4 py-2 bg-secondary border border-border text-foreground
              rounded-xl text-sm font-medium hover:bg-secondary/70 hover:border-primary/40 transition-all active:scale-95">
            {item.word}
          </button>
        ))}
      </div>

      <div className="mb-6">
        {checked === null ? (
          <button onClick={() => load(current)} disabled={selected.length === 0}
            className="inline-flex items-center gap-2 px-5 py-3 bg-secondary hover:bg-secondary/70 disabled:opacity-40 text-muted-foreground font-medium rounded-xl transition-colors border border-border">
            <RotateCcw className="w-4 h-4" />Собрать заново
          </button>
        ) : (
          <button key="next" onClick={handleNext} autoFocus
            className="w-full py-3 bg-primary-solid hover:opacity-90 text-white font-semibold rounded-xl transition-colors">
            Следующее предложение →
          </button>
        )}
      </div>

      <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-xl">
        <p className="text-xs text-primary font-medium mb-2 flex items-center gap-1"><Sparkles className="w-3 h-3"/>AI предложения</p>
        <div className="flex gap-2">
          <input value={aiTopic} onChange={e=>setAiTopic(e.target.value)} placeholder="Тема..." className="flex-1 bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none min-h-[44px]"/>
          <button aria-label="Составить предложения" onClick={() => void generateSentences()} disabled={aiLoading}
            className="px-3 py-2 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white rounded-lg text-xs font-medium min-h-[44px]">
            {aiLoading?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:<Sparkles className="w-3.5 h-3.5"/>}
          </button>
        </div>
      </div>
    </div>
  );
}
