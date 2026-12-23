import { RotateCcw } from 'lucide-react'

/** Вместо нулей и пустого экрана, когда данные не пришли. */
export function LoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div role="alert" className="py-16 text-center">
      <p className="text-xl font-semibold">{title}</p>
      <p className="text-muted-foreground mt-1.5">Твои данные на месте. Проверь интернет и попробуй ещё раз.</p>
      <button onClick={onRetry} className="btn-violet mt-6"><RotateCcw className="w-5 h-5" />Повторить</button>
    </div>
  )
}
