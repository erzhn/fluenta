/** Логотип Fluenta: буква F, перекладина которой проведена ручкой. Те же фигуры в public/logo-icon.svg и иконках. */
export function Logo({ className = 'w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={`shrink-0 h-auto ${className}`}>
      <path d="M15 43V13a7 7 0 0 1 7-7h18" fill="none" stroke="currentColor" strokeWidth="8.5" />
      <path d="M4 28.5c6-6.5 11.5-6.5 17-2.5s11 5 19-2.5" fill="none" stroke="var(--pen)" strokeWidth="6.5" strokeLinecap="round" />
    </svg>
  )
}
