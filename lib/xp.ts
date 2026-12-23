import { supabase } from './supabase'
import { localDate } from './date'
import { studyClock } from './study-time'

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
 * Начисляет XP и минуты, проведённые за занятием. Дневной лимит, бонус и стрик
 * считает функция award_xp в базе (scripts/setup-supabase.sql).
 * @returns новый общий XP или null, если начислить не удалось
 */
export async function awardXP(amount: number): Promise<number | null> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user) return null
  const { data, error } = await supabase.rpc('award_xp', {
    p_amount: Math.round(amount),
    p_minutes: studyClock.take(),
    p_date: localDate(),
  })
  if (error) {
    console.error('[awardXP]', error.message)
    return null
  }
  window.dispatchEvent(new Event(XP_EVENT))
  return data as number
}

const REWARDED_KEY = 'fluenta_rewarded'

/** Отмечает задание. Возвращает false, если за него сегодня уже дали XP. */
export function claimReward(storage: Pick<Storage, 'getItem' | 'setItem'>, userId: string, task: string, today = localDate()): boolean {
  const key = `${REWARDED_KEY}_${userId}`
  let tasks: string[] = []
  try {
    const saved = JSON.parse(storage.getItem(key) ?? 'null') as { date: string; tasks: string[] } | null
    if (saved?.date === today) tasks = saved.tasks
  } catch (error) {
    console.warn('[xp]', error)
  }
  if (tasks.includes(task)) return false
  storage.setItem(key, JSON.stringify({ date: today, tasks: [...tasks, task] }))
  return true
}

/** XP за одно и то же задание даётся раз в день. Время повтора всё равно записывается. */
export async function awardOnce(task: string, amount: number): Promise<number | null> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user) return null
  return awardXP(claimReward(localStorage, session.user.id, task) ? amount : 0)
}
