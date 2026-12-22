import type { SupabaseClient } from '@supabase/supabase-js'

export const AI_REQUESTS_PER_MINUTE = 20

const windows = new Map<string, { count: number; resetAt: number }>()

/** Лимит в памяти процесса. Возвращает false, если лимит исчерпан. */
export function hitMemoryLimit(key: string, limit = AI_REQUESTS_PER_MINUTE, now = Date.now()): boolean {
  if (windows.size > 5000) {
    for (const [k, w] of windows) if (now >= w.resetAt) windows.delete(k)
  }
  const entry = windows.get(key)
  if (!entry || now >= entry.resetAt) {
    windows.set(key, { count: 1, resetAt: now + 60_000 })
    return true
  }
  if (entry.count >= limit) return false
  entry.count++
  return true
}

/**
 * Общий для всех инстансов лимит хранится в базе (функция consume_ai_quota).
 * Если база не ответила, остаётся лимит в памяти.
 */
export async function allowAIRequest(supabase: SupabaseClient, userId: string): Promise<boolean> {
  if (!hitMemoryLimit(userId)) return false
  const { data, error } = await supabase.rpc('consume_ai_quota')
  if (error) {
    console.error('[rate-limit] consume_ai_quota:', error.message)
    return true
  }
  return data !== false
}
