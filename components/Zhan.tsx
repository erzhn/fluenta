/** Zhan, AI-репетитор: подпись ручкой, как учитель подписывает работу. Размер задаётся классом. */
export function Zhan({ className = 'w-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={`shrink-0 h-auto ${className}`}
      fill="none" stroke="var(--pen)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 11c8-3 17-2 26-1.5C28 19 18 28 9 38c10-4 20-5 31-1.5" />
      <path d="M16 25c5.5-1.5 11-1.5 17-.5" />
    </svg>
  )
}
