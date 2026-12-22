'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { XP_EVENT } from '@/lib/xp'
import { currentStreak } from '@/lib/streak'
import type { Profile } from '@/types'

const COLUMNS = 'user_id,full_name,email,cefr_level,daily_goal_minutes,learning_goal,native_language,xp,streak,last_active,onboarding_completed'

export type ProfilePatch = Partial<Pick<Profile,
  'full_name' | 'cefr_level' | 'daily_goal_minutes' | 'learning_goal' | 'native_language' | 'onboarding_completed'>>

interface ProfileState {
  /** loading — сессия ещё проверяется, guest — не вошёл, user — вошёл */
  status: 'loading' | 'guest' | 'user'
  userId: string | null
  email: string
  profile: Profile | null
  /** Профиль уже запрошен: загружен или не удалось загрузить */
  profileLoaded: boolean
  refresh: () => Promise<void>
  /** Возвращает true, если изменения сохранены в базе. */
  save: (patch: ProfilePatch) => Promise<boolean>
}

const ProfileContext = createContext<ProfileState | null>(null)

async function fetchProfile(userId: string, email: string): Promise<Profile | null> {
  const load = () => supabase.from('profiles').select(COLUMNS).eq('user_id', userId).maybeSingle()
  let { data, error } = await load()
  if (!data && !error) {
    // Обычно строку создаёт триггер в базе. Это запасной путь для старых аккаунтов.
    const { error: insertError } = await supabase.from('profiles').insert({ user_id: userId, email })
    if (insertError) throw insertError
    ;({ data, error } = await load())
  }
  if (error) throw error
  if (!data) return null
  const profile = data as Profile
  return { ...profile, streak: currentStreak(profile.streak, profile.last_active) }
}

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<{ userId: string; email: string } | null>(null)
  const [status, setStatus] = useState<ProfileState['status']>('loading')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileLoaded, setProfileLoaded] = useState(false)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      const user = next?.user
      setSession((prev) => {
        if (!user) return null
        return prev?.userId === user.id ? prev : { userId: user.id, email: user.email ?? '' }
      })
      setStatus(user ? 'user' : 'guest')
      if (!user) { setProfile(null); setProfileLoaded(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  const refresh = useCallback(async () => {
    if (!session) return
    try {
      setProfile(await fetchProfile(session.userId, session.email))
    } catch (error) {
      console.error('[profile]', error)
    } finally {
      setProfileLoaded(true)
    }
  }, [session])

  useEffect(() => {
    if (!session) return
    let active = true
    fetchProfile(session.userId, session.email)
      .then((next) => { if (active) setProfile(next) })
      .catch((error) => console.error('[profile]', error))
      .finally(() => { if (active) setProfileLoaded(true) })
    window.addEventListener(XP_EVENT, refresh)
    return () => { active = false; window.removeEventListener(XP_EVENT, refresh) }
  }, [session, refresh])

  const save = useCallback(async (patch: ProfilePatch) => {
    if (!session) return false
    const { data, error } = await supabase
      .from('profiles').update(patch).eq('user_id', session.userId).select('user_id')
    if (error || !data.length) {
      console.error('[profile] save:', error?.message ?? 'profile row not found')
      return false
    }
    setProfile((prev) => (prev ? { ...prev, ...patch } : prev))
    return true
  }, [session])

  const value = useMemo<ProfileState>(() => ({
    status, userId: session?.userId ?? null, email: session?.email ?? '', profile, profileLoaded, refresh, save,
  }), [status, session, profile, profileLoaded, refresh, save])

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile(): ProfileState {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}
