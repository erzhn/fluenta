'use client'
import { useState } from 'react'
import { count } from '@/lib/plural'
import { StickyNote, Check, X } from 'lucide-react'

/** Заметка к уроку. Хранится в браузере. Рендерится только на клиенте, внутри открытого урока. */
export function LessonNotes({ lessonId }: { lessonId: string }) {
  const key = `fluenta_note_${lessonId}`
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(() => localStorage.getItem(key) ?? '')
  const [saved, setSaved] = useState(false)


  function save() {
    if (note.trim()) localStorage.setItem(key, note)
    else localStorage.removeItem(key)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <div className="fixed bottom-40 right-4 md:bottom-32 sm:right-6 z-40">
      {open && (
        <div className="mb-2 w-72 sm:w-80 bg-background border border-border rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="text-foreground text-sm font-semibold inline-flex items-center gap-1.5"><StickyNote className="w-4 h-4" strokeWidth={1.75} /> Заметки</p>
            <button onClick={() => setOpen(false)} aria-label="Закрыть заметки" className="p-2 -m-2 text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
          </div>
          <textarea
            aria-label="Текст заметки"
            value={note}
            onChange={e => { setNote(e.target.value); setSaved(false) }}
            placeholder="Запиши новые слова, правила, примеры..."
            rows={8}
            className="w-full bg-transparent px-4 py-3 text-muted-foreground text-sm placeholder:text-muted-foreground
              outline-none resize-none leading-relaxed"
          />
          <div className="flex items-center justify-between px-4 py-2 border-t border-border">
            <span className="text-muted-foreground text-xs">{count(note.length, ['символ', 'символа', 'символов'])}</span>
            <button onClick={save}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                saved ? 'bg-green-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-primary/20 text-primary hover:bg-primary/30'
              }`}>
              {saved ? <span className="inline-flex items-center gap-1"><Check className="w-3 h-3" strokeWidth={2.5} /> Сохранено</span> : 'Сохранить'}
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 px-3 py-3 sm:px-4 rounded-2xl shadow-xl transition-all ${
          open
            ? 'bg-primary text-white shadow-primary/30'
            : 'bg-card border-2 border-primary/40 text-primary hover:border-primary/70 shadow-black/40'
        } ${note ? 'ring-2 ring-primary/50' : ''}`}
        aria-label="Заметки к уроку" aria-expanded={open}>
        <StickyNote className="w-4 h-4" strokeWidth={1.75} />
        <span className="hidden sm:inline text-sm font-semibold">Заметки</span>
        {note && <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />}
      </button>
    </div>
  );
}
