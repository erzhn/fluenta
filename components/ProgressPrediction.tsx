import { ArrowRight, Crown, Lightbulb } from 'lucide-react'
import { localDateOffset } from '@/lib/date'
import { LEVELS, type Level } from '@/lib/levels'
import { count } from '@/lib/plural'
import { parseLocalDate } from '@/lib/streak'

interface Props {
  /** Сколько уроков осталось пройти на текущем уровне */
  lessonsLeft: number
  currentLevel: Level
  /** Среднее за последние 7 дней, включая дни без занятий */
  dailyAvgMinutes: number
}

/** Сколько уроков в день человек проходит при таком темпе (урок занимает около 20 минут). */
const MINUTES_PER_LESSON = 20

export function ProgressPrediction({ lessonsLeft, currentLevel, dailyAvgMinutes }: Props) {
  const nextLevel = LEVELS[LEVELS.indexOf(currentLevel) + 1]
  const daysAt = (minutes: number) => Math.ceil((lessonsLeft * MINUTES_PER_LESSON) / minutes)

  if (!nextLevel) return (
    <div className="bg-card border border-border rounded-2xl p-5 text-center">
      <Crown className="w-7 h-7 mx-auto mb-2 text-amber-600 dark:text-amber-400" strokeWidth={1.5} />
      <p className="text-foreground font-semibold">C1 — последний уровень курса</p>
    </div>
  )

  const days = dailyAvgMinutes > 0 ? daysAt(dailyAvgMinutes) : null
  const target = days === null ? null : localDateOffset(days)

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <h2 className="text-foreground font-bold text-sm mb-4">Прогноз</h2>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <p className="text-muted-foreground text-xs mb-1">Текущий уровень</p>
          <p className="text-foreground font-bold text-xl">{currentLevel}</p>
        </div>
        <ArrowRight className="w-5 h-5 text-muted-foreground" />
        <div className="flex-1">
          <p className="text-muted-foreground text-xs mb-1">Следующий</p>
          <p className="text-primary font-bold text-xl">{nextLevel}</p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-xs mb-1">Осталось уроков</p>
          <p className="text-foreground font-bold text-xl">{lessonsLeft}</p>
        </div>
      </div>

      <p className="bg-secondary rounded-xl p-3 text-foreground text-sm">
        {lessonsLeft === 0
          ? <>Все уроки уровня {currentLevel} пройдены. Пройди тест уровня и переходи к {nextLevel}.</>
          : days === null || target === null
            ? 'Позанимайся на этой неделе, и здесь появится прогноз.'
            : <>В среднем {dailyAvgMinutes} мин в день. Так ты закончишь уроки уровня {currentLevel} примерно{' '}
                <strong>{parseLocalDate(target).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.</>}
      </p>

      {lessonsLeft > 0 && dailyAvgMinutes < MINUTES_PER_LESSON && (
        <p className="text-muted-foreground text-xs flex items-start gap-1.5 mt-3">
          <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
          При {MINUTES_PER_LESSON} минутах в день хватит {count(daysAt(MINUTES_PER_LESSON), ['дня', 'дней', 'дней'])}.
        </p>
      )}
    </div>
  )
}
