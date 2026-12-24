import { useCallback, useState } from 'react'
import { useProfile } from '@/components/ProfileProvider'
import { readDraft, writeDraft } from '@/lib/drafts'

/** Состояние, которое переживает смену вкладки и обновление страницы. Рендерится только на клиенте, после входа. */
export function useDraft<T>(name: string, initial: () => T): [T, (next: T | ((prev: T) => T)) => void] {
  const { userId } = useProfile()
  const [value, setValue] = useState<T>(() => readDraft<T>(userId, name) ?? initial())

  const update = useCallback((next: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const result = typeof next === 'function' ? (next as (prev: T) => T)(prev) : next
      writeDraft(userId, name, result)
      return result
    })
  }, [userId, name])

  return [value, update]
}
