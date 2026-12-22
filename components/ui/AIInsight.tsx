'use client'

import { Loader2, Sparkles } from 'lucide-react'

/** Блок «анализ от AI»: до запроса кнопка, после ответа текст и совет. */
export function AIInsight({ title, hint, loading, result, onRequest, onReset }: {
  title: string
  hint: string
  loading: boolean
  result: { text: string; tip: string } | null
  onRequest: () => void
  onReset: () => void
}) {
  return (
    <section className="bg-card rounded-3xl p-5 sm:p-6">
      <h2 className="text-xl flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" />{title}</h2>
      {result ? (
        <div role="status" className="mt-3 space-y-3">
          <p>{result.text}</p>
          <p className="bg-background rounded-2xl p-4"><strong>Что дальше:</strong> {result.tip}</p>
          <button onClick={onReset} className="text-sm font-medium text-primary">Обновить</button>
        </div>
      ) : (
        <>
          <p className="text-muted-foreground mt-1">{hint}</p>
          <button onClick={onRequest} disabled={loading}
            className="mt-4 inline-flex items-center gap-2 px-5 rounded-xl bg-background font-medium disabled:opacity-60">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}{loading ? 'Анализирую...' : 'Анализировать'}
          </button>
        </>
      )}
    </section>
  )
}
