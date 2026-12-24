import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { countDueWords } from '@/lib/user-words'
import { useProfile } from '@/components/ProfileProvider'

/** Число слов на повторение, null пока не загружено. Обновляется при переходе между страницами. */
export function useDueWords(): number | null {
  const { userId } = useProfile()
  const pathname = usePathname()
  const [due, setDue] = useState<number | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    countDueWords()
      .then((n) => { if (active) setDue(n) })
      .catch((error) => console.error('[useDueWords]', error))
    return () => { active = false }
  }, [userId, pathname])

  return due
}
