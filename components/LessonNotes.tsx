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
        className={`relative w-11 -mr-2.5 flex items-center justify-center rounded-xl hover:bg-card ${open ? 'text-primary' : ''}`}>
        <StickyNote className="w-5 h-5" />
        {note.trim() && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary-solid" />}
      </button>
      {open && (
        <div className="fixed z-40 bottom-24 md:bottom-6 right-4 sm:right-6 w-72 sm:w-80 bg-popover text-popover-foreground rounded-3xl overflow-hidden">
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
            <span className="text-muted-foreground text-sm">{count(note.length, ['символ', 'символа', 'символов'])}</span>
            <span className="text-muted-foreground text-sm">Сохраняется само</span>
          </div>
        </div>
      )}
    </>
  )
}
