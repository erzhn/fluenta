import { Check, Plus } from 'lucide-react'

/** Плюс, который добавляет слово в словарь, или галочка, если оно уже там. */
export function SaveWordButton({ word, saved, onToggle, className = '' }: {
  word: string
  saved: boolean
  onToggle: () => void
  className?: string
}) {
  return (
    <button type="button" onClick={onToggle} aria-label={`${saved ? 'Убрать из словаря' : 'Добавить в словарь'}: ${word}`}
      className={`shrink-0 w-11 h-11 rounded-lg flex items-center justify-center transition-colors ${
        saved ? 'bg-marker text-[#1C1633]' : 'bg-secondary text-muted-foreground hover:text-foreground'
      } ${className}`}>
      {saved ? <Check className="w-4 h-4" strokeWidth={2.5} /> : <Plus className="w-4 h-4" />}
    </button>
  )
}
