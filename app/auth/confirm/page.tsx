'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

// Ссылка из письма приносит токены в хеше. Вход по ?code= обрабатывает /auth/callback.
async function signInFromLink(): Promise<boolean> {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const access_token = params.get('access_token')
  const refresh_token = params.get('refresh_token')
  if (access_token && refresh_token) {
    const { data } = await supabase.auth.setSession({ access_token, refresh_token })
    if (data.session) return true
  }
  const { data: { session } } = await supabase.auth.getSession()
  return Boolean(session)
}

export default function AuthConfirmPage() {
  const router = useRouter()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    signInFromLink()
      .catch(() => false)
      .then((ok) => {
        if (!active) return
        if (ok) router.replace('/dashboard')
        else setFailed(true)
      })
    return () => { active = false }
  }, [router])

  return (
    <main className="min-h-dvh bg-background flex flex-col items-center justify-center gap-4 p-4 text-center">
      <p role="status" className="text-lg text-foreground">
        {failed ? 'Не удалось войти. Возможно, ссылка устарела.' : 'Входим...'}
      </p>
      {failed && <Link href="/auth/login" className="text-primary underline">Получить новый код</Link>}
    </main>
  )
}
