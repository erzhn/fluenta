import { ArrowRight, Crown, Lightbulb } from 'lucide-react'
import { localDateOffset } from '@/lib/date'
import { LEVELS, type Level } from '@/lib/levels'
import { count } from '@/lib/plural'
import { parseLocalDate } from '@/lib/streak'

interface Props {
  /** Сколько уроков осталось пройти на текущем уровне */
  lessonsLeft: number
  /** Сколько минут займут эти уроки */
  minutesLeft: number
  currentLevel: Level
  /** Среднее за последние 7 дней, включая дни без занятий */
  dailyAvgMinutes: number
}

/** Темп, который советуем тем, кто занимается меньше. */
const ADVISED_MINUTES = 20

export function ProgressPrediction({ lessonsLeft, minutesLeft, currentLevel, dailyAvgMinutes }: Props) {
  const nextLevel = LEVELS[LEVELS.indexOf(currentLevel) + 1]
  const daysAt = (minutes: number) => Math.ceil(minutesLeft / minutes)

  if (!nextLevel) return (
    <div className="bg-card rounded-3xl p-5 text-center">
      <Crown className="w-7 h-7 mx-auto mb-2 text-warning" strokeWidth={1.5} />
      <p className="text-foreground font-semibold">C1 — последний уровень курса</p>
    </div>
  )

  const days = dailyAvgMinutes > 0 ? daysAt(dailyAvgMinutes) : null
  const target = days === null ? null : localDateOffset(days)

  return (
    <div className="bg-card rounded-3xl p-5">
      <h2 className="text-xl mb-4">Прогноз</h2>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <p className="text-muted-foreground text-sm mb-1">Текущий уровень</p>
          <p className="text-foreground font-bold text-xl">{currentLevel}</p>
        </div>
        <ArrowRight className="w-5 h-5 text-muted-foreground" />
        <div className="flex-1">
          <p className="text-muted-foreground text-sm mb-1">Следующий</p>
          <p className="text-primary font-bold text-xl">{nextLevel}</p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-sm mb-1">Осталось уроков</p>
          <p className="text-foreground font-bold text-xl">{lessonsLeft}</p>
        </div>
      </div>

      <p className="bg-background rounded-2xl p-4">
        {lessonsLeft === 0
          ? <>Все уроки уровня {currentLevel} пройдены. Пройди тест уровня и переходи к {nextLevel}.</>
          : days === null || target === null
            ? 'Позанимайся на этой неделе, и здесь появится прогноз.'
            : <>В среднем {dailyAvgMinutes} мин в день. Так ты закончишь уроки уровня {currentLevel} примерно{' '}
                <strong>{parseLocalDate(target).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</strong></>}
      </p>

      {lessonsLeft > 0 && dailyAvgMinutes < ADVISED_MINUTES && (
        <p className="text-muted-foreground text-sm flex items-start gap-1.5 mt-3">
          <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-warning" strokeWidth={1.75} />
          При {ADVISED_MINUTES} минутах в день хватит {count(daysAt(ADVISED_MINUTES), ['дня', 'дней', 'дней'])}.
        </p>
      )}
    </div>
  )
}
