'use client'
import { Volume2, Check, Plus } from 'lucide-react'
import { useSavedWords } from '@/hooks/useSavedWords'
import { speak } from '@/lib/speech'
import { getWordOfDay } from '@/lib/word-of-day'

export function WordOfDay() {
  const word = getWordOfDay()
  const savedWords = useSavedWords()
  const added = savedWords.has(word.word)

  return (
    <div className="bg-gradient-to-br from-[#6366f1]/10 to-[#8b5cf6]/10 border border-primary/20 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-primary uppercase tracking-wider">Слово дня</span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary">{word.level}</span>
      </div>
      <div className="flex items-center gap-3 mb-2">
        <h3 className="text-foreground text-2xl font-bold">{word.word}</h3>
        <button onClick={() => void speak(word.word, { rate: 0.85 })}
          className="w-8 h-8 rounded-lg bg-secondary hover:bg-secondary/70 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Послушать слово">
          <Volume2 className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>
      <p className="text-muted-foreground text-sm mb-1">{word.transcription}</p>
      <p className="text-primary font-medium mb-3">{word.translation}</p>
      <p className="text-muted-foreground text-sm italic mb-4">&ldquo;{word.example}&rdquo;</p>
      <button onClick={() => void savedWords.toggle({ word: word.word, translation: word.translation, context: word.example })}
        className={`w-full py-2 rounded-xl text-sm font-medium transition-all ${
          added
            ? 'bg-green-500/10 border border-green-500/20 text-emerald-600 dark:text-emerald-400'
            : 'bg-secondary hover:bg-secondary/70 border border-border text-muted-foreground hover:text-foreground'
        }`}>
        <span className="inline-flex items-center justify-center gap-1.5">
          {added ? <><Check className="w-4 h-4" strokeWidth={2} /> В словаре</> : <><Plus className="w-4 h-4" strokeWidth={2} /> Добавить в словарь</>}
        </span>
      </button>
    </div>
  );
}
