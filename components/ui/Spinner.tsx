import { Loader2 } from 'lucide-react'

export function Spinner({ label = 'Загрузка' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center py-24">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
