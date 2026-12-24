'use client'

import type { ReactNode } from 'react'
import { useProfile } from '@/components/ProfileProvider'
import { Spinner } from '@/components/ui/Spinner'
import { toLevel, type Level } from '@/lib/levels'

/** Ждёт профиль и открывает раздел на уровне ученика. */
export function WithLevel({ children }: { children: (level: Level) => ReactNode }) {
  const { profile, profileLoaded } = useProfile()
  return profileLoaded ? children(toLevel(profile?.cefr_level)) : <Spinner />
}
