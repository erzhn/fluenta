'use client'
import { lastDates, parseLocalDate, weekDates } from '@/lib/streak'
import type { DayActivity } from '@/lib/activity'

const WEEKS = 12
/** Сколько дней истории нужно календарю. */
export const CALENDAR_DAYS = WEEKS * 7

export function StreakCalendar({ activity }: { activity: Map<string, DayActivity> }) {
  // Столбцы начинаются с понедельника, иначе подписи дней не совпадут с клетками.
  const start = weekDates(parseLocalDate(lastDates(CALENDAR_DAYS - 7)[0]))[0]
  const days = lastDates(CALENDAR_DAYS).filter((date) => date >= start).map((date) => {
    const minutes = activity.get(date)?.minutes ?? 0
    const level = minutes === 0 ? 0 : minutes < 10 ? 1 : minutes < 20 ? 2 : minutes < 40 ? 3 : 4
    return { date, minutes, level }
  })

  const colors = ['var(--border)', '#6366f140', '#6366f180', '#6366f1c0', '#6366f1']
  const labels = ['Пн', '', 'Ср', '', 'Пт', '', 'Вс']

  const weeks: typeof days[] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="text-foreground font-semibold text-sm">Активность</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>меньше</span>
          {colors.map((c, i) => (
            <div key={i} className="w-3 h-3 rounded-sm" style={{ background: c }} />
          ))}
          <span>больше</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          <div className="flex flex-col gap-1 mr-1">
            {labels.map((l, i) => (
              <div key={i} className="h-3 text-[10px] text-muted-foreground flex items-center w-4">{l}</div>
            ))}
          </div>
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day, di) => (
                <div key={di}
                  title={`${parseLocalDate(day.date).toLocaleDateString('ru-RU')}: ${day.minutes} мин`}
                  className="w-3 h-3 rounded-sm "
                  style={{ background: colors[day.level] }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
