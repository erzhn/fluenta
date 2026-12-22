'use client'
import { useState } from 'react'
import { count } from '@/lib/plural'
import { StickyNote, X } from 'lucide-react'

/** Заметка к уроку. Хранится в браузере. Рендерится только на клиенте, внутри открытого урока. */
export function LessonNotes({ lessonId }: { lessonId: string }) {
  const key = `fluenta_note_${lessonId}`
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(() => localStorage.getItem(key) ?? '')

  // Сохраняем при каждом изменении, чтобы текст не пропал при выходе из урока.
  function change(text: string) {
    setNote(text)
    if (text.trim()) localStorage.setItem(key, text)
    else localStorage.removeItem(key)
  }

  return (
    <>
      <button onClick={() => setOpen(!open)} aria-label="Заметки к уроку" aria-expanded={open}
        className={`relative inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
          open ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
        }`}>
        <StickyNote className="w-4 h-4" strokeWidth={1.75} />
        <span className="hidden sm:inline">Заметки</span>
        {note.trim() && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
      </button>
      {open && (
        <div className="fixed z-40 bottom-24 md:bottom-6 right-4 sm:right-6 w-72 sm:w-80 bg-background border border-border rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="text-foreground text-sm font-semibold inline-flex items-center gap-1.5"><StickyNote className="w-4 h-4" strokeWidth={1.75} /> Заметки</p>
            <button onClick={() => setOpen(false)} aria-label="Закрыть заметки" className="p-2 -m-2 text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
          </div>
          <textarea
            aria-label="Текст заметки"
            value={note}
            autoFocus onChange={e => change(e.target.value)}
            placeholder="Запиши новые слова, правила, примеры..."
            rows={8}
            className="w-full bg-transparent px-4 py-3 text-foreground text-sm placeholder:text-muted-foreground
              outline-none resize-none leading-relaxed"
          />
          <div className="flex items-center justify-between px-4 py-2 border-t border-border">
            <span className="text-muted-foreground text-xs">{count(note.length, ['символ', 'символа', 'символов'])}</span>
            <span className="text-muted-foreground text-xs">Сохраняется само</span>
          </div>
        </div>
      )}
    </>
  )
}
