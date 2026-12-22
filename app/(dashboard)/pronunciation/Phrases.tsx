'use client'
import { useState, useRef } from 'react'
import { Sparkles, Loader2, Volume2, Mic, Square, PartyPopper, ThumbsUp, Megaphone, RotateCcw, X } from 'lucide-react'
import { textTone } from '@/lib/utils'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { useRecognition } from '@/hooks/useRecognition'
import { matchScore, speak } from '@/lib/speech'
import { awardXP, XP_REWARDS } from '@/lib/xp'

const PHRASES: Record<string, string[]> = {
  A1: [
    'Hello, my name is Anna.',
    'I am from Kazakhstan.',
    'How are you today?',
    'I like to eat apples.',
    'The weather is nice today.',
    'Can you help me please?',
    'I want a cup of tea.',
    'Where is the bathroom?',
  ],
  A2: [
    'I have been learning English for two years.',
    'Could you speak more slowly please?',
    'What time does the next bus arrive?',
    'I would like to book a table for two.',
    'The meeting starts at nine o\'clock.',
    'I really enjoy watching movies in English.',
  ],
  B1: [
    'I\'m particularly interested in environmental issues.',
    'Could you elaborate on that point a little more?',
    'The situation is considerably more complex than it appears.',
    'I\'d appreciate it if you could send me the report.',
    'We need to find a sustainable solution to this problem.',
  ],
  B2: [
    'The unprecedented growth has had far-reaching consequences.',
    'I\'d like to draw your attention to several key considerations.',
    'The data suggests a correlation between these two variables.',
    'We ought to thoroughly evaluate the potential risks involved.',
  ],
  C1: [
    'The multifaceted nature of this phenomenon warrants careful examination.',
    'One cannot underestimate the ramifications of such a paradigm shift.',
    'The juxtaposition of these perspectives yields fascinating insights.',
  ],
}

type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'

interface Attempt {
  phrase: string
  heard: string
  score: number
}

export function Phrases() {
  const [level, setLevel] = useState<Level>('A1')
  const [phraseIdx, setPhraseIdx] = useState(0)
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiTopic, setAiTopic] = useState('')
  const [aiPhrases, setAiPhrases] = useState<string[]>([])
  const [usingAI, setUsingAI] = useState(false)
  async function generatePhrases() {
    const data = await generate<{phrases:string[]}>('pronunciation_phrases', aiTopic||'everyday situations', level)
    if (data?.phrases?.length) { setAiPhrases(data.phrases); setUsingAI(true); setPhraseIdx(0) }
  }
  const speech = useRecognition()
  const [heard, setHeard] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  // Фразы, за которые XP уже начислен — защита от фарма при повторных попытках
  const rewardedRef = useRef<Set<string>>(new Set())

  const currentPhrases = usingAI && aiPhrases.length > 0 ? aiPhrases : (PHRASES[level] ?? [])
  const phrase = currentPhrases[phraseIdx % Math.max(1, currentPhrases.length)]

  function startListening() {
    setHeard('')
    setScore(null)
    speech.start((text) => {
      if (!text) return
      const s = matchScore(phrase, text)
      setHeard(text)
      setScore(s)
      setAttempts(a => [...a, { phrase, heard: text, score: s }])
      // XP за удачное произношение — один раз на фразу
      if (s >= 80 && !rewardedRef.current.has(phrase)) {
        rewardedRef.current.add(phrase)
        void awardXP(XP_REWARDS.PRONUNCIATION, 1)
      }
    })
  }

  function nextPhrase() {
    setPhraseIdx(i => i + 1)
    setHeard('')
    setScore(null)
  }

  const avgScore = attempts.length > 0
    ? Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)
    : null

  return (
    <div className="max-w-2xl mx-auto pb-8">
      <div className="flex items-center justify-between mb-6">
        <PageHero className="flex-1" title="Фразы" icon={Mic} accent="#fb7185" motif="waveform"
          subtitle="Послушай и повтори фразу" />
        {avgScore !== null && (
          <div className="text-right">
            <p className="text-foreground font-semibold text-lg">{avgScore}%</p>
            <p className="text-muted-foreground text-xs">средний балл</p>
          </div>
        )}
      </div>

      <div className="flex gap-2 mb-6">
        {(['A1','A2','B1','B2','C1'] as Level[]).map(l => (
          <button key={l} onClick={() => { speech.reset(); setLevel(l); setPhraseIdx(0); setHeard(''); setScore(null) }}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all border ${
              level === l ? 'bg-primary-solid border-primary-solid text-white' : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}>
            {l}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 mb-6 text-center">
        <p className="text-muted-foreground text-xs uppercase tracking-wider mb-4">Повтори вслух:</p>
        <p className="text-foreground text-xl sm:text-2xl font-medium leading-relaxed mb-6">
          &ldquo;{phrase}&rdquo;
        </p>
        <button onClick={() => void speak(phrase, { rate: 0.85 })}
          className="px-6 py-2.5 bg-secondary hover:bg-secondary/70 border border-border text-muted-foreground
            hover:text-foreground rounded-xl text-sm font-medium transition-all inline-flex items-center gap-2">
          <Volume2 className="w-4 h-4" strokeWidth={1.75} /> Послушать произношение
        </button>
      </div>

      <div className="flex justify-center mb-6">
        <button
          aria-label={speech.recording ? 'Остановить запись' : 'Начать запись'}
          onClick={speech.recording ? speech.stop : startListening}
          className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl transition-all shadow-lg ${
            speech.recording
              ? 'bg-red-500 shadow-red-500/30 scale-110 animate-pulse'
              : 'bg-primary-solid shadow-[#6366f1]/30 hover:scale-105'
          }`}>
          {speech.recording ? <Square className="w-7 h-7 text-white" fill="currentColor" /> : <Mic className="w-8 h-8 text-white" strokeWidth={1.75} />}
        </button>
      </div>
      <p className="text-center text-muted-foreground text-sm mb-6">
        {speech.recording ? speech.transcript || 'Слушаю, говори' : 'Нажми, чтобы начать запись'}
      </p>

      {heard && score !== null && (
        <div className={`rounded-2xl p-5 mb-4 border ${
          score >= 80 ? 'bg-green-500/10 border-green-500/20' :
          score >= 50 ? 'bg-yellow-500/10 border-yellow-500/20' :
          'bg-red-500/10 border-red-500/20'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-foreground font-semibold">Результат</p>
            <p className="text-2xl font-bold"
              style={{ color: textTone(score >= 80 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444') }}>
              {score}%
            </p>
          </div>
          <p className="text-muted-foreground text-sm mb-1">Я услышал:</p>
          <p className="text-muted-foreground italic mb-3">&ldquo;{heard}&rdquo;</p>
          <p className="text-muted-foreground text-sm inline-flex items-center gap-1.5">
            {score >= 90 ? <><PartyPopper className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Превосходное произношение!</> :
             score >= 70 ? <><ThumbsUp className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Хорошо! Попробуй ещё раз для совершенства.</> :
             score >= 50 ? <><Megaphone className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Неплохо! Говори чётче и медленнее.</> :
             <><RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Попробуй ещё раз. Послушай образец и повтори.</>}
          </p>
        </div>
      )}

      <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl mb-3">
        <p className="text-xs text-primary font-medium mb-2 flex items-center gap-1"><Sparkles className="w-3 h-3"/>AI фразы {usingAI&&'· AI режим'}</p>
        <div className="flex gap-2">
          <input value={aiTopic} onChange={e=>setAiTopic(e.target.value)} placeholder="hotel, airport, shopping..." className="flex-1 bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none min-h-[44px]"/>
          <button aria-label="Подобрать фразы" onClick={generatePhrases} disabled={aiLoading} className="px-3 py-2 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white rounded-lg text-xs min-h-[44px]">
            {aiLoading?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:<Sparkles className="w-3.5 h-3.5"/>}
          </button>
          {usingAI&&<button onClick={()=>{setUsingAI(false);setAiPhrases([])}} aria-label="Вернуть обычные фразы" className="px-3 py-2 bg-secondary border border-border text-muted-foreground rounded-lg min-h-[44px]"><X className="w-4 h-4" /></button>}
        </div>
      </div>

      {score !== null && (
        <div className="flex gap-3">
          <button onClick={() => { setHeard(''); setScore(null) }}
            className="flex-1 py-3 bg-secondary hover:bg-secondary/70 text-muted-foreground font-medium rounded-xl transition-colors border border-border">
            ↺ Повторить
          </button>
          <button onClick={nextPhrase}
            className="flex-1 py-3 bg-primary-solid hover:opacity-90 text-white font-semibold rounded-xl transition-colors">
            Следующая фраза →
          </button>
        </div>
      )}

      {attempts.length > 0 && (
        <div className="mt-6">
          <p className="text-muted-foreground text-xs uppercase tracking-wider mb-3">История попыток</p>
          <div className="space-y-2">
            {attempts.slice(-5).reverse().map((a, i) => (
              <div key={i} className="flex items-center justify-between bg-muted rounded-xl px-4 py-2.5">
                <span className="text-muted-foreground text-sm truncate flex-1">{a.phrase}</span>
                <span className="font-bold ml-3 shrink-0"
                  style={{ color: textTone(a.score >= 80 ? '#10b981' : a.score >= 50 ? '#f59e0b' : '#ef4444') }}>
                  {a.score}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}