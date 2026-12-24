'use client'

import { useEffect, useState } from 'react'

const DURATION_MS = 900

/** Число, плавно «доезжающее» до значения. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const progress = reduced ? 1 : Math.min(1, (now - start) / DURATION_MS)
      setShown(value * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span>{Math.round(shown).toLocaleString('ru-RU')}</span>
}
