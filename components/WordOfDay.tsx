'use client'
import { Bookmark, Volume2 } from 'lucide-react'
import { useSavedWords } from '@/hooks/useSavedWords'
import { speak } from '@/lib/speech'
import { getWordOfDay } from '@/lib/word-of-day'

const ICON_BUTTON = 'w-11 h-11 flex items-center justify-center rounded-xl hover:bg-secondary transition-colors'

export function WordOfDay() {
  const word = getWordOfDay()
  const savedWords = useSavedWords()
  const added = savedWords.has(word.word)

  return (
    <section aria-label="Слово дня" className="border-t border-border py-6">
      <div className="flex items-center -mt-2 -mr-2">
        <p className="flex-1 text-sm text-muted-foreground">Слово дня</p>
        <button onClick={() => void speak(word.word, { rate: 0.85 })} aria-label="Послушать слово" className={ICON_BUTTON}>
          <Volume2 className="w-5 h-5" />
        </button>
        <button onClick={() => void savedWords.toggle({ word: word.word, translation: word.translation, context: word.example })}
          aria-pressed={added} aria-label="Сохранить в словарь" title={added ? 'Убрать из словаря' : 'Добавить в словарь'}
          className={`${ICON_BUTTON} ${added ? 'text-primary' : ''}`}>
          <Bookmark className={`w-5 h-5 ${added ? 'fill-current' : ''}`} />
        </button>
      </div>
      <h2 className="text-[32px] leading-tight break-words"><span className="marked">{word.word}</span></h2>
      <p className="font-ipa text-[15px] text-muted-foreground mt-1">{word.transcription}</p>
      <p className="font-semibold mt-1">{word.translation}</p>
      <p className="text-muted-foreground mt-2">{word.example}</p>
    </section>
  )
}
