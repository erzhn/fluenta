'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useHydrated } from '@/hooks/useHydrated'
import { CheckCircle2, XCircle, Info, Zap, type LucideIcon } from 'lucide-react'

interface ToastAction { label: string; onClick: () => void }
interface Toast { id: string; message: string; type: 'success' | 'error' | 'info' | 'xp'; action?: ToastAction }

let addToastFn: ((toast: Omit<Toast, 'id'>) => void) | null = null

export function toast(message: string, type: Toast['type'] = 'success', action?: ToastAction) {
  addToastFn?.({ message, type, action })
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const mounted = useHydrated()
  const close = (id: string) => setToasts(p => p.filter(x => x.id !== id))

  useEffect(() => {
    addToastFn = (t) => {
      const id = Math.random().toString(36).slice(2)
      setToasts(p => [...p, { ...t, id }])
      // На кнопку «Вернуть» нужно больше времени, чем на чтение.
      setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.action ? 8000 : 4000)
    }
    return () => { addToastFn = null }
  }, [])

  if (!mounted) return null

  const colors = {
    success: 'bg-tint-green text-on-green',
    error: 'bg-tint-coral text-on-coral',
    info: 'bg-tint-blue text-on-blue',
    xp: 'bg-tint-yellow text-on-yellow',
  }
  const icons: Record<Toast['type'], LucideIcon> = { success: CheckCircle2, error: XCircle, info: Info, xp: Zap }

  return createPortal(
    <div role="status" className="fixed top-20 inset-x-4 sm:left-auto sm:right-6 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => {
        const Icon = icons[t.type]
        return (
        <div key={t.id}
          className={`flex items-center gap-2.5 px-5 py-3.5 rounded-2xl font-medium shadow-lg shadow-black/10 ${colors[t.type]}`}
          style={{ animation: 'slideUp 0.2s ease-out' }}>
          <Icon className="w-5 h-5 shrink-0" strokeWidth={2} />
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button onClick={() => { t.action?.onClick(); close(t.id) }}
              className="pointer-events-auto shrink-0 -my-2 -mr-2 px-3 min-h-11 font-semibold underline underline-offset-4">{t.action.label}</button>
          )}
        </div>
      )})}
    </div>,
    document.body
  )
}
