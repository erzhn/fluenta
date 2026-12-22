import { count, MINUTES } from '@/lib/plural'
import { parseLocalDate } from '@/lib/streak'

/** Минуты занятий за последние дни. Последний столбец — сегодня. */
export function MinutesChart({ days }: { days: { date: string; minutes: number }[] }) {
  const max = Math.max(...days.map((d) => d.minutes), 1)
  const total = days.reduce((sum, d) => sum + d.minutes, 0)
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 className="text-xl">Минуты занятий по дням</h2>
        <span className="text-sm text-muted-foreground whitespace-nowrap">{total} мин</span>
      </div>
      <ul className="grid grid-cols-7 gap-2 sm:gap-3">
        {days.map((day, i) => {
          const today = i === days.length - 1
          const date = parseLocalDate(day.date)
          return (
            <li key={day.date} className={`text-center text-sm ${today ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
              <span className="sr-only">{date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}: {count(day.minutes, MINUTES)}</span>
              <span aria-hidden className="block">{day.minutes}</span>
              <span aria-hidden className="flex items-end h-24 my-1.5">
                <span className={`block w-full ${day.minutes ? 'rounded-xl bg-primary-solid' : 'rounded-full bg-secondary'}`}
                  style={{ height: day.minutes ? `${Math.max(18, (day.minutes / max) * 100)}%` : 6 }} />
              </span>
              <span aria-hidden className="block capitalize">{date.toLocaleDateString('ru-RU', { weekday: 'short' })}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
