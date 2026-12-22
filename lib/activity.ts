import { supabase } from './supabase'

export interface DayActivity { date: string; minutes: number; xp: number }

/** Активность по дням с указанной локальной даты: Map «дата → минуты и XP». */
export async function loadActivity(userId: string, since: string): Promise<Map<string, DayActivity>> {
  const { data, error } = await supabase
    .from('daily_activity').select('date,minutes_studied,xp_earned')
    .eq('user_id', userId).gte('date', since)
  if (error) throw error
  return new Map(data.map((row) => [
    row.date as string,
    { date: row.date as string, minutes: row.minutes_studied ?? 0, xp: row.xp_earned ?? 0 },
  ]))
}

type CountedTable = 'vocabulary' | 'ai_conversations'

export async function countRows(table: CountedTable, userId: string): Promise<number> {
  const { count, error } = await supabase
    .from(table).select('id', { count: 'exact', head: true }).eq('user_id', userId)
  if (error) throw error
  return count ?? 0
}

export async function completedLessonIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('lessons_progress').select('lesson_id').eq('user_id', userId).eq('completed', true)
  if (error) throw error
  return new Set(data.map((row) => row.lesson_id as string))
}
