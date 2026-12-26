'use client'

/** Скрипт, который браузер выполняет до первой отрисовки, пока React ещё не загружен. */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      // В браузере React не выполняет такие скрипты и предупреждает о них, поэтому там это просто текст.
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
