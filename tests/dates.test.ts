import { describe, expect, it } from 'vitest'
import { localDate, localDateOffset } from '@/lib/date'
import { currentStreak, lastDates, parseLocalDate, weekDates } from '@/lib/streak'

describe('даты', () => {
  it('день считается по местному времени', () => {
    expect(localDate(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
  it('сдвиг переходит через границу года', () => {
    expect(localDateOffset(1, new Date(2026, 11, 31))).toBe('2027-01-01')
  })
  it('parseLocalDate и localDate взаимно обратны', () => {
    expect(localDate(parseLocalDate('2026-02-28'))).toBe('2026-02-28')
  })
  it('неделя начинается с понедельника, в том числе для воскресенья', () => {
    const week = weekDates(new Date(2026, 11, 20))
    expect(week[0]).toBe('2026-12-14')
    expect(week[6]).toBe('2026-12-20')
  })
  it('lastDates заканчивается сегодняшним днём', () => {
    expect(lastDates(3, new Date(2026, 2, 1))).toEqual(['2026-02-27', '2026-02-28', '2026-03-01'])
  })
})

describe('currentStreak', () => {
  const today = new Date(2026, 11, 20)
  it('сохраняется сегодня и на следующий день после занятия', () => {
    expect(currentStreak(5, '2026-12-20', today)).toBe(5)
    expect(currentStreak(5, '2026-12-19', today)).toBe(5)
  })
  it('обнуляется после пропущенного дня', () => {
    expect(currentStreak(5, '2026-12-18', today)).toBe(0)
    expect(currentStreak(5, null, today)).toBe(0)
  })
})
