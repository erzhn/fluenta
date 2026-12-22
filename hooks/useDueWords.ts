import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { countDueWords } from '@/lib/user-words'
import { useProfile } from '@/components/ProfileProvider'

/** Число слов на повторение. Обновляется при переходе между страницами. */
export function useDueWords(): number {
  const { userId } = useProfile()
  const pathname = usePathname()
  const [due, setDue] = useState(0)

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
