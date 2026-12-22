/** Логотип Fluenta: реплика с полосками голоса. Те же фигуры в public/logo-icon.svg и иконках. */
export function Logo({ className = 'w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 50" aria-hidden className={`shrink-0 h-auto text-primary-solid ${className}`}>
      <path fill="currentColor" d="M16 0h16a16 16 0 0 1 16 16v13a16 16 0 0 1-16 16H9l-7.4 4.8A1 1 0 0 1 0 49V16A16 16 0 0 1 16 0Z" />
      <path d="M11.4 19.5v6M19.8 13v19M28.2 17v11M36.6 20.5v4" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}
