/** Быстрее вдумчиво не читают даже носители языка. */
const MAX_WPM = 600

/** Скорость в словах за минуту или null, если за это время текст нельзя было прочитать. */
export function readingSpeed(words: number, ms: number): number | null {
  const wpm = Math.round(words / (ms / 60_000))
  return wpm > MAX_WPM ? null : wpm
}
