import { localDateOffset } from './date'

/** Стрик для показа: если вчера и сегодня занятий не было, серия уже прервана. */
export function currentStreak(streak: number, lastActive: string | null, today: Date = new Date()): number {
  if (!lastActive) return 0
  return lastActive >= localDateOffset(-1, today) && lastActive <= localDateOffset(1, today) ? streak : 0
}

/** Даты недели с понедельника, в которую попадает day. */
export function weekDates(day: Date = new Date()): string[] {
  const mondayShift = (day.getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => localDateOffset(i - mondayShift, day))
}

/** Последние n дней, включая сегодня, от старых к новым. */
export function lastDates(n: number, day: Date = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => localDateOffset(i - n + 1, day))
}

/** YYYY-MM-DD как локальная полночь: new Date('2026-01-01') дал бы полночь UTC. */
export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}


