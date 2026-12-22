import { supabase } from './supabase'
import { localDate } from './date'

export const XP_REWARDS = {
  AI_CONVERSATION: 20,
  FLASHCARD_SESSION: 15,
  PRONUNCIATION: 20,
  WRITING_CHECK: 15,
  EXERCISE_CORRECT: 5,
} as const

/** Событие, по которому ProfileProvider обновляет XP и стрик на экране. */
export const XP_EVENT = 'fluenta:xp'

/**
 * Начисляет XP и минуты. Дневной лимит, бонус и стрик считает функция
 * award_xp в базе (scripts/setup-supabase.sql).
 * @param minutes 10 — для урока или целой сессии, 1–3 — для одного упражнения
 * @returns новый общий XP или null, если начислить не удалось
 */
export async function awardXP(amount: number, minutes = 10): Promise<number | null> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user) return null
  const { data, error } = await supabase.rpc('award_xp', {
    p_amount: Math.round(amount),
    p_minutes: Math.round(minutes),
    p_date: localDate(),
  })
  if (error) {
    console.error('[awardXP]', error.message)
    return null
  }
  window.dispatchEvent(new Event(XP_EVENT))
  return data as number
}
