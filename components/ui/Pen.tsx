import type { ReactNode } from 'react'

/** Галочка, поставленная ручкой. */
export function PenCheck({ className = 'w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 26" aria-hidden className={`shrink-0 h-auto ${className}`}>
      <path d="M3 14l8 9L25 3" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Правка: было зачёркнуто, стало написано рядом от руки. */
export function PenFix({ wrong, right }: { wrong: ReactNode; right: ReactNode }) {
  return (
    <>
      <s className="text-struck decoration-pen decoration-2">{wrong}</s>{' '}
      <span className="hand text-[1.3em]">{right}</span>
    </>
  )
}
