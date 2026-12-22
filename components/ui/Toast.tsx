'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useHydrated } from '@/hooks/useHydrated'
import { CheckCircle2, XCircle, Info, Zap, type LucideIcon } from 'lucide-react'

interface Toast { id: string; message: string; type: 'success' | 'error' | 'info' | 'xp' }

let addToastFn: ((toast: Omit<Toast, 'id'>) => void) | null = null

export function toast(message: string, type: Toast['type'] = 'success') {
  addToastFn?.({ message, type })
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const mounted = useHydrated()

  useEffect(() => {
    addToastFn = (t) => {
      const id = Math.random().toString(36).slice(2)
      setToasts(p => [...p, { ...t, id }])
      setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), 4000)
    }
    return () => { addToastFn = null }
  }, [])

  if (!mounted) return null

  const colors = {
    success: 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400',
    error: 'border-red-500/50 text-red-600 dark:text-red-400',
    info: 'border-primary/50 text-primary',
    xp: 'border-amber-500/50 text-amber-600 dark:text-amber-400',
  }
  const icons: Record<Toast['type'], LucideIcon> = { success: CheckCircle2, error: XCircle, info: Info, xp: Zap }

  return createPortal(
    <div role="status" className="fixed top-20 inset-x-4 sm:left-auto sm:right-6 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => {
        const Icon = icons[t.type]
        return (
        <div key={t.id}
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border bg-card text-sm font-medium shadow-lg ${colors[t.type]}`}
          style={{ animation: 'slideUp 0.2s ease-out' }}>
          <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
          <span>{t.message}</span>
        </div>
      )})}
    </div>,
    document.body
  )
}
