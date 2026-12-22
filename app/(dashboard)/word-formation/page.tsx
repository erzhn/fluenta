'use client'
import { useState } from 'react'
import { Check, X, Layers } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import { AFFIXES } from '@/lib/word-formation-data'

export default function WordFormationPage() {
  const [selected, setSelected] = useState(AFFIXES[0])
  const [quizMode, setQuizMode] = useState(false)
  const [quizIdx, setQuizIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [score, setScore] = useState({ correct: 0, total: 0 })

  const prefixes = AFFIXES.filter(a => a.type === 'prefix')
  const suffixes = AFFIXES.filter(a => a.type === 'suffix')

  const quizItems = selected.examples
  const quizItem = quizItems[quizIdx % quizItems.length]

  function checkAnswer() {
    const correct = answer.trim().toLowerCase() === quizItem.formed.toLowerCase()
    setResult(correct)
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }))
    if (correct) awardXP(XP_REWARDS.EXERCISE_CORRECT, 1).catch(() => {})
  }

  function nextQuiz() {
    setQuizIdx(i => i + 1)
    setAnswer('')
    setResult(null)
  }

  return (
    <div className="max-w-4xl mx-auto pb-8">
      <PageHero title="Словообразование" icon={Layers} accent="#84cc16" motif="letters"
        subtitle="Префиксы и суффиксы английского языка" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Левая панель — список аффиксов */}
        <div className="lg:col-span-1">
          <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">Префиксы</p>
          <div className="space-y-1 mb-4">
            {prefixes.map(a => (
              <button key={a.id} onClick={() => { setSelected(a); setQuizMode(false); setQuizIdx(0); setAnswer(''); setResult(null) }}
                className={`w-full text-left px-4 py-2.5 rounded-xl transition-all flex items-center justify-between ${
                  selected.id === a.id ? 'bg-primary/20 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
                }`}>
                <span className="font-mono font-bold">{a.affix}</span>
                <span className="text-xs opacity-60">{a.level}</span>
              </button>
            ))}
          </div>
          <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">Суффиксы</p>
          <div className="space-y-1">
            {suffixes.map(a => (
              <button key={a.id} onClick={() => { setSelected(a); setQuizMode(false); setQuizIdx(0); setAnswer(''); setResult(null) }}
                className={`w-full text-left px-4 py-2.5 rounded-xl transition-all flex items-center justify-between ${
                  selected.id === a.id ? 'bg-primary/20 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
                }`}>
                <span className="font-mono font-bold">{a.affix}</span>
                <span className="text-xs opacity-60">{a.level}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Правая панель — детали */}
        <div className="lg:col-span-2">
          <div className="bg-card border border-border rounded-2xl p-6 mb-4">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-3xl font-bold font-mono text-primary">{selected.affix}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                {selected.type === 'prefix' ? 'Префикс' : 'Суффикс'} · {selected.level}
              </span>
            </div>
            <p className="text-muted-foreground text-sm mb-5">Значение: {selected.meaning}</p>

            <div className="space-y-2">
              {selected.examples.map((ex, i) => (
                <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 bg-muted rounded-xl">
                  <span className="text-muted-foreground text-sm sm:w-24">{ex.base}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-foreground font-semibold sm:flex-1">{ex.formed}</span>
                  <span className="text-muted-foreground text-sm">{ex.translation}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Упражнение */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-foreground font-semibold text-sm">Упражнение</p>
              <span className="text-muted-foreground text-xs">{score.correct}/{score.total}</span>
            </div>

            {!quizMode ? (
              <button onClick={() => setQuizMode(true)}
                className="w-full py-3 bg-primary hover:opacity-90 text-white font-medium rounded-xl transition-colors">
                Начать упражнение
              </button>
            ) : (
              <>
                <p className="text-muted-foreground text-sm mb-3">
                  Добавь <span className="text-primary font-bold">{selected.affix}</span> к слову:
                </p>
                <p className="text-foreground text-2xl font-bold text-center py-4 bg-muted rounded-xl mb-4">
                  {quizItem.base}
                </p>
                {result === null ? (
                  <>
                    <input type="text" value={answer} onChange={e => setAnswer(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && answer && checkAnswer()}
                      placeholder="Напиши получившееся слово"
                      className="w-full bg-secondary border border-border rounded-xl px-4 py-3
                        text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50 mb-3" />
                    <button onClick={checkAnswer} disabled={!answer}
                      className="w-full py-3 bg-primary hover:opacity-90 disabled:opacity-40 text-white font-medium rounded-xl transition-colors">
                      Проверить
                    </button>
                  </>
                ) : (
                  <>
                    <div className={`p-3 rounded-xl mb-3 text-center border ${result ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                      <p className={`font-semibold ${result ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        <span className="inline-flex items-center gap-1.5">{result ? <><Check className="w-4 h-4" strokeWidth={2.5} /> Правильно!</> : <><X className="w-4 h-4" strokeWidth={2.5} /> Правильно: {quizItem.formed}</>}</span>
                      </p>
                      <p className="text-muted-foreground text-sm mt-1">{quizItem.translation}</p>
                    </div>
                    <button onClick={nextQuiz}
                      className="w-full py-3 bg-secondary hover:bg-secondary/70 text-foreground font-medium rounded-xl transition-colors">
                      Следующее →
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
