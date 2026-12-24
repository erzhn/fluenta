/** Больше этого за одно начисление не записываем: скорее всего, человек отошёл от экрана. */
export const MAX_MINUTES = 20
const MINUTE = 60_000

/** Считает время, пока вкладка на экране. Часы передаются отдельно, чтобы их можно было проверить тестом. */
export function createStudyClock(now: () => number = Date.now) {
  let spent = 0
  let from: number | null = now()

  function collect() {
    if (from === null) return
    spent += now() - from
    from = now()
  }

  return {
    pause() { collect(); from = null },
    resume() { from ??= now() },
    /** Новый раздел: время на прошлой странице без занятий не считаем. */
    restart() {
      spent = Math.min(spent, 0)
      if (from !== null) from = now()
    },
    /** Минуты с прошлого начисления. Остаток от округления учтётся в следующий раз. */
    take(): number {
      collect()
      const minutes = Math.max(0, Math.round(spent / MINUTE))
      if (minutes > MAX_MINUTES) {
        spent = 0
        return MAX_MINUTES
      }
      spent -= minutes * MINUTE
      return minutes
    },
  }
}

export const studyClock = createStudyClock()
