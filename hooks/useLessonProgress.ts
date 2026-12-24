import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { awardXP } from '@/lib/xp'
import { lessonLevel, xpForLesson, type CompletedLessons, type LessonResult } from '@/lib/lesson-progress'
import type { Level } from '@/lib/levels'
import { useProfile } from '@/components/ProfileProvider'
import { toast } from '@/components/ui/Toast'

/** Прогресс гостя. После входа он переносится в аккаунт. */
const GUEST_KEY = 'fluenta_lesson_progress'

function readGuest(): CompletedLessons {
  try {
    return JSON.parse(localStorage.getItem(GUEST_KEY) ?? 'null')?.completedLessons ?? {}
  } catch {
    return {}
  }
}

const toRow = (userId: string, id: string, r: LessonResult) => ({
  user_id: userId, lesson_id: id, completed: true, score: r.score, completed_at: r.completedAt,
})

async function loadForUser(userId: string): Promise<CompletedLessons> {
  const { data, error } = await supabase
    .from('lessons_progress').select('lesson_id,score,completed_at').eq('user_id', userId).eq('completed', true)
  if (error) throw error
  const server: CompletedLessons = Object.fromEntries(data.map((r) => [
    r.lesson_id, { score: r.score ?? 0, completedAt: r.completed_at ?? '' },
  ]))

  const guest = Object.entries(readGuest())
  const missing = guest.filter(([id]) => !server[id])
  if (missing.length) {
    // База вернёт только новые строки, поэтому XP не начислится дважды.
    const { data: added, error: saveError } = await supabase
      .from('lessons_progress')
      .upsert(missing.map(([id, r]) => toRow(userId, id, r)), { onConflict: 'user_id,lesson_id', ignoreDuplicates: true })
      .select('lesson_id')
    if (saveError) throw saveError
    for (const { lesson_id } of added) await awardXP(xpForLesson(lessonLevel(lesson_id)))
  }
  // Удаляем только после успешного переноса, чтобы прогресс не достался другому аккаунту.
  if (guest.length) localStorage.removeItem(GUEST_KEY)
  return { ...Object.fromEntries(missing), ...server }
}

export function useLessonProgress() {
  const { status, userId } = useProfile()
  const [completed, setCompleted] = useState<CompletedLessons>({})
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (status === 'loading') return
    let active = true
    const load = userId ? loadForUser(userId) : Promise.resolve().then(readGuest)
    load
      .then((next) => { if (active) setCompleted(next) })
      .catch((error) => {
        console.error('[lessons]', error)
        if (active) setFailed(true)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [status, userId, attempt])

  const retry = useCallback(() => {
    setFailed(false)
    setLoading(true)
    setAttempt((n) => n + 1)
  }, [])

  /** Сохраняет урок. XP начисляется только за первое прохождение. */
  const complete = useCallback(async (lesson: { id: string; level: Level }, score: number) => {
    const previous = completed[lesson.id]
    if (previous && previous.score >= score) return
    const result: LessonResult = { score, completedAt: previous?.completedAt || new Date().toISOString() }

    if (userId) {
      const { error } = await supabase
        .from('lessons_progress').upsert(toRow(userId, lesson.id, result), { onConflict: 'user_id,lesson_id' })
      if (error) {
        console.error('[lessons]', error)
        toast('Урок не сохранился. Проверь интернет и пройди тест ещё раз.', 'error')
        return
      }
      if (!previous) await awardXP(xpForLesson(lesson.level))
    } else {
      localStorage.setItem(GUEST_KEY, JSON.stringify({ completedLessons: { ...completed, [lesson.id]: result } }))
    }
    setCompleted((prev) => ({ ...prev, [lesson.id]: result }))
  }, [completed, userId])

  return { completed, loading, failed, retry, complete }
}
