'use client'
import { useState, useRef } from 'react'
import { Sparkles, Loader2, PartyPopper, ThumbsUp, Dumbbell, Volume2, Check, X, Turtle } from 'lucide-react'
import { sameAnswer } from '@/lib/answers'
import { textTone } from '@/lib/utils'
import { PageHero } from '@/components/ui/PageHero'
import { useAIGenerate } from '@/hooks/useAIGenerate'
import { speak as say } from '@/lib/speech'
import { count, WORDS } from '@/lib/plural'
import { awardXP, XP_REWARDS } from '@/lib/xp'

const TOPICS_BY_LEVEL: Record<string, string[]> = {
  A1: ['daily life', 'food', 'colors', 'numbers', 'family', 'weather', 'animals', 'body'],
  A2: ['travel', 'shopping', 'work', 'hobbies', 'sports', 'health', 'city', 'school'],
  B1: ['environment', 'technology', 'culture', 'emotions', 'business', 'media', 'politics', 'science'],
  B2: ['economy', 'philosophy', 'literature', 'psychology', 'engineering', 'law', 'medicine', 'art'],
  C1: ['linguistics', 'geopolitics', 'epistemology', 'rhetoric', 'neuroscience', 'ethics', 'sociology'],
}

const DICTATION_WORDS: Record<string, { word: string; hint?: string }[]> = {
  A1: [
    { word: 'apple' }, { word: 'house' }, { word: 'water' }, { word: 'family' },
    { word: 'school' }, { word: 'book' }, { word: 'friend' }, { word: 'happy' },
    { word: 'morning' }, { word: 'telephone' }, { word: 'beautiful' }, { word: 'together' },
    { word: 'yesterday' }, { word: 'important' }, { word: 'because' },
  ],
  A2: [
    { word: 'comfortable' }, { word: 'interesting' }, { word: 'different' },
    { word: 'government' }, { word: 'environment' }, { word: 'experience' },
    { word: 'necessary' }, { word: 'opportunity' }, { word: 'definitely' },
    { word: 'restaurant' }, { word: 'information' }, { word: 'understand' },
    { word: 'communication' }, { word: 'entertainment' }, { word: 'relationship' },
  ],
  B1: [
    { word: 'achievement' }, { word: 'approximately' }, { word: 'circumstances' },
    { word: 'consequently' }, { word: 'contemporary' }, { word: 'controversy' },
    { word: 'enthusiasm' }, { word: 'exaggerate' }, { word: 'extraordinary' },
    { word: 'particularly' }, { word: 'phenomenon' }, { word: 'pronunciation' },
    { word: 'sophisticated' }, { word: 'simultaneously' }, { word: 'unconscious' },
  ],
  B2: [
    { word: 'accommodation' }, { word: 'acknowledgement' }, { word: 'conscientious' },
    { word: 'entrepreneurial' }, { word: 'miscellaneous' }, { word: 'perseverance' },
    { word: 'bureaucracy' }, { word: 'catastrophe' }, { word: 'surveillance' },
    { word: 'meteorological' }, { word: 'psychological' }, { word: 'unprecedented' },
    { word: 'pharmaceutical' }, { word: 'choreography' }, { word: 'reconnaissance' },
  ],
  C1: [
    { word: 'idiosyncratic' }, { word: 'onomatopoeia' }, { word: 'ephemeral' },
    { word: 'surreptitious' }, { word: 'perspicacious' }, { word: 'magnanimous' },
    { word: 'serendipitous' }, { word: 'mellifluous' }, { word: 'ubiquitous' },
    { word: 'labyrinthine' }, { word: 'quintessential' }, { word: 'loquacious' },
    { word: 'perfunctory' }, { word: 'obsequious' }, { word: 'recalcitrant' },
  ],
}

type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'
interface Result { word: string; userAnswer: string; correct: boolean }

export default function DictationPage() {
  const [level, setLevel] = useState<Level>('A1')
  const [started, setStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userInput, setUserInput] = useState('')
  const { generate, loading: aiLoading } = useAIGenerate()
  const [aiTopic, setAiTopic] = useState('')
  const [currentTopic, setCurrentTopic] = useState('')
  const [aiWordList, setAiWordList] = useState<string[]>([])
  const [usingAI, setUsingAI] = useState(false)
  async function generateWords() {
    const topics = TOPICS_BY_LEVEL[level] ?? TOPICS_BY_LEVEL.B1
    const t = aiTopic.trim() || topics[Math.floor(Math.random() * topics.length)]
    const data = await generate<{words:string[]}>('dictation_words', t, level)
    if (data?.words?.length) { setAiWordList(data.words); setUsingAI(true); setCurrentTopic(t); setCurrentIndex(0); setStarted(false); setUserInput('') }
  }

  const [results, setResults] = useState<Result[]>([])
  const [showAnswer, setShowAnswer] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [finished, setFinished] = useState(false)
  const [playCount, setPlayCount] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const currentWordList = usingAI && aiWordList.length > 0
    ? aiWordList.map(w=>({word:w}))
    : (DICTATION_WORDS[level] ?? [])
  const ROUND_SIZE = 10
  const sessionWords = currentWordList.slice(0, ROUND_SIZE)
  const current = sessionWords[currentIndex]

  async function speak(text: string, slow = false) {
    setIsPlaying(true)
    await say(text, { rate: slow ? 0.6 : 0.9 })
    setIsPlaying(false)
  }

  function handlePlay() {
    setPlayCount(c => c + 1)
    speak(current.word)
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  function handlePlaySlow() { speak(current.word, true) }

  function handleCheck() {
    const correct = sameAnswer(userInput, current.word)
    setResults(r => [...r, { word: current.word, userAnswer: userInput.trim(), correct }])
    setShowAnswer(true)
  }

  function handleNext() {
    if (currentIndex + 1 >= sessionWords.length) {
      setFinished(true)
      awardXP(XP_REWARDS.FLASHCARD_SESSION).catch(() => {})
    } else {
      setCurrentIndex(i => i + 1)
      setUserInput('')
      setShowAnswer(false)
      setPlayCount(0)
      setTimeout(() => {
        speak(sessionWords[currentIndex + 1].word)
        inputRef.current?.focus()
      }, 500)
    }
  }

  function handleStart() {
    setStarted(true)
    setCurrentIndex(0)
    setResults([])
    setUserInput('')
    setShowAnswer(false)
    setFinished(false)
    setPlayCount(0)
    setTimeout(() => {
      speak(sessionWords[0].word)
      inputRef.current?.focus()
    }, 300)
  }

  function handleRestart() {
    setStarted(false)
    setFinished(false)
    setResults([])
    setCurrentIndex(0)
    setUserInput('')
    setShowAnswer(false)
  }

  const score = results.filter(r => r.correct).length

  if (finished) {
    return (
      <div className="max-w-2xl mx-auto pb-8">
        <h1 className="text-2xl font-bold text-foreground mb-8"><span className="gradient-text">Диктант</span> завершён</h1>
        <div className="bg-card border border-border rounded-2xl p-6 mb-6 text-center">
          <div className="text-5xl font-bold mb-2"
            style={{ color: textTone(score >= 8 ? '#10b981' : score >= 5 ? '#f59e0b' : '#ef4444') }}>
            {score}/{sessionWords.length}
          </div>
          <p className="text-muted-foreground inline-flex items-center gap-1.5">
            {score >= 8 ? <><PartyPopper className="w-4 h-4" strokeWidth={1.75} /> Отлично! Ты великолепно справился!</> :
             score >= 5 ? <><ThumbsUp className="w-4 h-4" strokeWidth={1.75} /> Хороший результат, продолжай практиковаться!</> :
             <><Dumbbell className="w-4 h-4" strokeWidth={1.75} /> Не сдавайся, повтори эти слова ещё раз!</>}
          </p>
        </div>

        <div className="space-y-2 mb-6">
          {results.map((r, i) => (
            <div key={i} className={`flex items-center justify-between p-3 rounded-xl border ${
              r.correct ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'
            }`}>
              <span className="text-foreground font-medium">{r.word}</span>
              <div className="flex items-center gap-3">
                {!r.correct && (
                  <span className="text-red-600 dark:text-red-400 text-sm line-through">{r.userAnswer || '(пусто)'}</span>
                )}
                <span className={r.correct ? 'text-emerald-600 dark:text-emerald-400 inline-flex' : 'text-muted-foreground'}>
                  {r.correct ? <Check className="w-4 h-4" strokeWidth={2.5} /> : r.word}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button onClick={handleRestart}
            className="flex-1 py-3 bg-primary-solid hover:opacity-90 text-white font-medium rounded-xl transition-colors">
            Попробовать снова
          </button>
          <button onClick={() => {
            const levels: Level[] = ['A1','A2','B1','B2','C1']
            const idx = levels.indexOf(level)
            setLevel(levels[Math.min(idx + 1, 4)])
            setUsingAI(false); setAiWordList([])
            handleRestart()
          }}
            className="flex-1 py-3 bg-secondary hover:bg-secondary/70 text-foreground font-medium rounded-xl transition-colors">
            Следующий уровень →
          </button>
        </div>
      </div>
    )
  }

  if (!started) {
    return (
      <div className="max-w-2xl mx-auto pb-8">
        <PageHero title="Диктант" icon={Volume2} accent="#ef4444" motif="waveform"
          subtitle="Прослушай слово и напиши его правильно" />

        <div className="grid grid-cols-5 gap-2 mb-8">
          {(['A1','A2','B1','B2','C1'] as Level[]).map(l => (
            <button key={l} onClick={() => { setLevel(l); setUsingAI(false); setAiWordList([]) }}
              className={`py-3 rounded-xl font-semibold transition-all border ${
                level === l
                  ? 'bg-primary-solid border-primary-solid text-white'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground'
              }`}>
              {l}
            </button>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 mb-6">
          <h3 className="text-foreground font-semibold mb-3">Как это работает</h3>
          <div className="space-y-2 text-muted-foreground text-sm">
            <p className="flex items-center gap-2"><Volume2 className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Слово прозвучит само, повторить можно кнопкой</p>
            <p className="flex items-center gap-2"><Check className="w-4 h-4 shrink-0" strokeWidth={2} /> Напиши что услышал в поле ввода</p>
            <p className="flex items-center gap-2"><Check className="w-4 h-4 shrink-0" strokeWidth={2} /> Нажми Enter: проверить, ещё раз Enter: дальше</p>
            <p className="flex items-center gap-2"><Turtle className="w-4 h-4 shrink-0" strokeWidth={1.75} /> Не расслышал? Прослушай медленно</p>
          </div>
        </div>

        {usingAI && (
          <p className="text-muted-foreground text-xs mb-3">
            Тема: <span className="text-primary">{currentTopic}</span>
          </p>
        )}

        <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-xl">
          <p className="text-xs text-primary font-medium mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3"/>AI слова {usingAI && `· ${count(aiWordList.length, WORDS)}`}
            {aiLoading && <Loader2 className="w-3 h-3 animate-spin ml-1" />}
          </p>
          {aiLoading && (
            <div className="space-y-2 mb-2">
              {[1,2,3].map(i => <div key={i} className="h-12 rounded-xl bg-card animate-pulse" />)}
            </div>
          )}
          <div className="flex gap-2">
            <input value={aiTopic} onChange={e => setAiTopic(e.target.value)} placeholder="science, business..." className="flex-1 bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none min-h-[44px]"/>
            <button aria-label="Подобрать слова" onClick={() => void generateWords()} disabled={aiLoading} className="px-3 py-2 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white rounded-lg text-xs min-h-[44px]">
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Sparkles className="w-3.5 h-3.5"/>}
            </button>
            {usingAI && <button onClick={() => {setUsingAI(false); setAiWordList([])}} aria-label="Вернуть обычный список" className="px-2 py-2 text-muted-foreground min-h-[44px]"><X className="w-4 h-4" /></button>}
          </div>
        </div>

        <button onClick={handleStart}
          className="btn-glow w-full py-4 bg-primary-solid hover:opacity-90 text-white font-semibold rounded-2xl text-lg transition-colors">
          Начать диктант ({count(sessionWords.length, WORDS)})
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto pb-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-foreground">Диктант · {level}</h1>
        <span className="text-muted-foreground text-sm">{currentIndex + 1} / {sessionWords.length}</span>
      </div>

      <div className="h-1.5 bg-secondary rounded-full mb-8 overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${(currentIndex / sessionWords.length) * 100}%` }} />
      </div>

      <div className="bg-card border border-border rounded-2xl p-8 mb-6 text-center">
        <div className="flex gap-3 justify-center mb-8">
          <button onClick={handlePlay} disabled={isPlaying}
            className="flex items-center gap-2 px-6 py-3 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white font-medium rounded-xl transition-all">
            {isPlaying ? (
              <span className="flex gap-1">
                <span className="w-1 h-4 bg-white rounded animate-bounce" style={{animationDelay:'0ms'}}/>
                <span className="w-1 h-4 bg-white rounded animate-bounce" style={{animationDelay:'150ms'}}/>
                <span className="w-1 h-4 bg-white rounded animate-bounce" style={{animationDelay:'300ms'}}/>
              </span>
            ) : <Volume2 className="w-4 h-4" strokeWidth={1.75} />}
            Воспроизвести
            {playCount > 0 && <span className="text-muted-foreground text-xs">×{playCount}</span>}
          </button>
          <button onClick={handlePlaySlow} disabled={isPlaying}
            className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/70 text-muted-foreground font-medium rounded-xl transition-all border border-border">
            <Turtle className="w-4 h-4" strokeWidth={1.75} /> Медленно
          </button>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={userInput}
          onChange={e => !showAnswer && setUserInput(e.target.value)}
          aria-label="Услышанное слово" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (!showAnswer && userInput.trim()) handleCheck() } }}
          disabled={showAnswer}
          placeholder="Напиши слово здесь..."
          className={`w-full text-center text-xl font-medium bg-secondary border rounded-xl px-4 py-4
            outline-none transition-all placeholder:text-muted-foreground text-foreground
            ${showAnswer
              ? results[results.length-1]?.correct
                ? 'border-green-500/50 bg-green-500/10'
                : 'border-red-500/50 bg-red-500/10'
              : 'border-border focus:border-primary/50'
            }`}
        />

        {showAnswer && (
          <div className="mt-4">
            {results[results.length-1]?.correct ? (
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold text-lg inline-flex items-center gap-1.5"><Check className="w-5 h-5" strokeWidth={2.5} /> Правильно!</p>
            ) : (
              <div>
                <p className="text-red-600 dark:text-red-400 font-semibold text-lg mb-1 inline-flex items-center gap-1.5"><X className="w-5 h-5" strokeWidth={2.5} /> Неправильно</p>
                <p className="text-foreground text-lg">Правильно: <span className="text-primary font-bold">{current.word}</span></p>
              </div>
            )}
          </div>
        )}
      </div>

      {!showAnswer ? (
        <button onClick={handleCheck} disabled={!userInput.trim()}
          className="w-full py-4 bg-primary-solid hover:opacity-90 disabled:opacity-40 text-white font-semibold rounded-2xl transition-colors">
          Проверить
        </button>
      ) : (
        <button key="next" onClick={handleNext} autoFocus
          className="w-full py-4 bg-secondary hover:bg-secondary/70 text-foreground font-semibold rounded-2xl transition-colors">
          {currentIndex + 1 >= sessionWords.length ? 'Посмотреть результаты' : 'Следующее слово →'}
        </button>
      )}

      {results.length > 0 && (
        <div className="flex gap-1.5 mt-4 justify-center flex-wrap">
          {results.map((r, i) => (
            <div key={i} className={`w-6 h-6 rounded-full flex items-center justify-center
              ${r.correct ? 'bg-green-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/20 text-red-600 dark:text-red-400'}`}>
              {r.correct ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <X className="w-3.5 h-3.5" strokeWidth={2.5} />}
            </div>
          ))}
          {Array.from({ length: sessionWords.length - results.length }).map((_, i) => (
            <div key={i} className="w-6 h-6 rounded-full bg-secondary" />
          ))}
        </div>
      )}
    </div>
  );
}