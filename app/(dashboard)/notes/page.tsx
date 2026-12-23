'use client'
import { useState } from 'react'
import Link from 'next/link'
import { LESSONS } from '@/lib/lessons-data'
import { ALL_MODULE_LESSONS } from '@/lib/modules-data'
import { count } from '@/lib/plural'
import { Sparkles, Loader2, StickyNote, X, Lightbulb } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { toast } from '@/components/ui/Toast'
import { useHydrated } from '@/hooks/useHydrated'
import { useAIGenerate } from '@/hooks/useAIGenerate'

interface Note { lessonId: string; title: string; content: string }

const NOTE_PREFIX = 'fluenta_note_'

function readNotes(): Note[] {
  const titles = new Map([...LESSONS, ...ALL_MODULE_LESSONS].map(l => [l.id, l.title]))
  return Object.keys(localStorage)
    .filter(key => key.startsWith(NOTE_PREFIX))
    .map(key => {
      const lessonId = key.slice(NOTE_PREFIX.length)
      return { lessonId, title: titles.get(lessonId) ?? lessonId, content: localStorage.getItem(key) ?? '' }
    })
    .filter(note => note.content.trim())
}

export default function NotesPage() {
  // Заметки лежат в браузере, на сервере их нет.
  return useHydrated() ? <Notes /> : null
}

function Notes() {
  const [notes, setNotes] = useState(readNotes)
  const { generate } = useAIGenerate()
  const [aiSummaries, setAiSummaries] = useState<Record<string,{summary:string,takeaways:string[]}>>({})
  const [loadingId, setLoadingId] = useState<string|null>(null)
  async function summarize(id: string, content: string) {
    setLoadingId(id)
    const data = await generate<{summary:string,takeaways:string[]}>('note_summary', content.slice(0,600))
    if (data) setAiSummaries(p => ({...p, [id]: data}))
    setLoadingId(null)
  }

  function deleteNote(lessonId: string) {
    const content = localStorage.getItem(NOTE_PREFIX + lessonId)
    localStorage.removeItem(NOTE_PREFIX + lessonId)
    setNotes(readNotes())
    if (content) toast('Заметка удалена', 'info', {
      label: 'Вернуть',
      onClick: () => { localStorage.setItem(NOTE_PREFIX + lessonId, content); setNotes(readNotes()) },
    })
  }

  return (
    <div className="max-w-3xl mx-auto pb-8">
      <PageHero title="Мои заметки"
        subtitle={`${count(notes.length, ['заметка', 'заметки', 'заметок'])} из уроков`} />

      {notes.length === 0 ? (
        <div className="text-center py-16">
          <StickyNote className="w-10 h-10 mx-auto mb-4 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-foreground font-semibold mb-2">Заметок пока нет</p>
          <p className="text-muted-foreground text-sm mb-6 flex items-center gap-1.5 flex-wrap justify-center">
            Открой любой урок и нажми на иконку <StickyNote className="w-3.5 h-3.5 inline" strokeWidth={1.75} /> вверху
          </p>
          <Link href="/lessons"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-solid text-white text-sm font-semibold hover:opacity-90 transition-opacity">
            Перейти к урокам
          </Link>
        </div>
      ) : (
        <div>
          {notes.map(note => (
            <div key={note.lessonId} className="border-t border-border py-6">
              <div className="flex items-start justify-between mb-2">
                <Link href={`/lessons?open=${note.lessonId}`}
                  className="text-lg text-foreground font-semibold hover:text-primary transition-colors">
                  {note.title}
                </Link>
                <button onClick={() => deleteNote(note.lessonId)} aria-label="Удалить заметку"
                  className="text-muted-foreground hover:text-destructive transition-colors ml-2 shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-muted-foreground text-sm whitespace-pre-wrap leading-relaxed">
                {note.content}
              </p>
              <div className="mt-3">
                {aiSummaries[note.lessonId] ? (
                  <div>
                    <p className="text-sm text-foreground mb-1">{aiSummaries[note.lessonId].summary}</p>
                    <div className="flex flex-wrap gap-1">
                      {aiSummaries[note.lessonId].takeaways.map((t,i)=>(
                        <span key={i} className="inline-flex items-center gap-1 text-sm bg-tint-blue text-primary px-2 py-0.5 rounded-full"><Lightbulb className="w-3 h-3" strokeWidth={2} /> {t}</span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button onClick={()=>summarize(note.lessonId, note.content)} disabled={loadingId===note.lessonId}
                    className="flex items-center gap-1.5 text-sm text-primary hover:text-foreground disabled:opacity-50 transition-colors min-h-[36px]">
                    {loadingId===note.lessonId?<><Loader2 className="w-3 h-3 animate-spin"/>Анализирую...</>:<><Sparkles className="w-3 h-3"/>AI резюме</>}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
