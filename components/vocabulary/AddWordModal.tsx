'use client'

import { useEffect, useState } from 'react'
import { toast } from '@/components/ui/Toast'
import { addWords } from '@/lib/user-words'

const INPUT = 'w-full bg-background border border-border rounded-xl px-4 py-3 text-foreground text-base focus:outline-none focus:border-primary'
const LABEL = 'block text-xs font-medium text-muted-foreground mb-1'

export function AddWordModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [word, setWord] = useState('')
  const [translation, setTranslation] = useState('')
  const [context, setContext] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function submit() {
    setSaving(true)
    try {
      const added = await addWords([{ word, translation, context }])
      if (added === 0) {
        toast('Это слово уже есть в словаре.', 'info')
        setSaving(false)
        return
      }
      onAdded()
      onClose()
    } catch (error) {
      console.error('[vocabulary]', error)
      toast('Не удалось сохранить слово. Попробуй ещё раз.', 'error')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <form role="dialog" aria-modal="true" aria-labelledby="add-word-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); void submit() }}
        className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm space-y-4">
        <h2 id="add-word-title" className="text-lg font-bold text-foreground">Добавить слово</h2>
        <div>
          <label htmlFor="word" className={LABEL}>Слово на английском</label>
          <input id="word" autoFocus value={word} onChange={(e) => setWord(e.target.value)} placeholder="perseverance" className={INPUT} />
        </div>
        <div>
          <label htmlFor="translation" className={LABEL}>Перевод</label>
          <input id="translation" value={translation} onChange={(e) => setTranslation(e.target.value)} placeholder="настойчивость" className={INPUT} />
        </div>
        <div>
          <label htmlFor="context" className={LABEL}>Пример (необязательно)</label>
          <input id="context" value={context} onChange={(e) => setContext(e.target.value)} placeholder="Her perseverance paid off." className={INPUT} />
        </div>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-border text-muted-foreground hover:text-foreground transition-colors">Отмена</button>
          <button type="submit" disabled={saving || !word.trim() || !translation.trim()}
            className="flex-1 py-3 rounded-xl bg-primary-solid text-white font-semibold disabled:opacity-50">
            {saving ? 'Сохраняем...' : 'Добавить'}
          </button>
        </div>
      </form>
    </div>
  )
}
