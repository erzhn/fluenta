'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { supabase } from '@/lib/supabase'

const RESEND_SECONDS = 60
const INPUT = 'w-full h-[52px] px-4 rounded-2xl bg-card text-base outline-none focus-visible:ring-2 focus-visible:ring-primary'
const LABEL = 'block text-sm text-muted-foreground mb-2'

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>
}

function LoginForm() {
  const router = useRouter()
  const linkFailed = useSearchParams().get('error') === 'link'
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(linkFailed ? 'Ссылка для входа не сработала. Получи код на почту.' : '')
  const [wait, setWait] = useState(0)

  // Уже вошёл — сразу в приложение
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) router.replace('/dashboard')
    })
  }, [router])

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function sendCode() {
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true },
    })
    if (error) {
      setError(error.status === 429
        ? 'Код уже отправлен. Подожди минуту и попробуй снова.'
        : 'Не удалось отправить код. Проверь адрес и интернет.')
    } else {
      setStep('code')
      setWait(RESEND_SECONDS)
    }
    setLoading(false)
  }

  function changeEmail() {
    setStep('email')
    setCode('')
    setError('')
  }

  async function verifyCode() {
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    if (error) {
      setError('Код неверный или устарел. Проверь его или запроси новый.')
      setLoading(false)
    } else {
      router.replace('/dashboard')
    }
  }

  const alert = error && <p role="alert" className="mb-4 px-4 py-3 rounded-2xl bg-tint-coral text-on-coral">{error}</p>

  return (
    <main className="min-h-dvh bg-background flex flex-col lg:grid lg:grid-cols-2 lg:p-4">
      <Link href="/" className={`bg-tint-blue rounded-b-3xl lg:rounded-2xl flex-col items-center justify-center gap-4 h-[34dvh] min-h-48 lg:h-auto ${step === 'code' ? 'hidden lg:flex' : 'flex'}`}>
        <span className="flex items-center gap-3 text-[32px] lg:text-[40px] font-bold tracking-[-0.045em]"><Logo className="w-12 lg:w-14" />Fluenta</span>
        <span aria-hidden className="hidden lg:block mt-10 text-[40px] xl:text-[52px] font-semibold tracking-[-0.04em] leading-tight">
          I <s className="text-struck decoration-pen decoration-4">can’t</s> <span className="hand text-[1.3em]">can</span><br />speak English
        </span>
      </Link>

      <div className="w-full max-w-md mx-auto px-5 py-8 lg:self-center">
        {step === 'email' ? (
          <>
            <h1 className="text-[32px] leading-tight">Войти в Fluenta</h1>
            <p className="text-muted-foreground mt-1.5 mb-8">Пришлём код на почту, пароль не нужен</p>
            {alert}
            <form onSubmit={(e) => { e.preventDefault(); void sendCode() }}>
              <label htmlFor="email" className={LABEL}>Email</label>
              <input id="email" type="email" autoComplete="email" value={email} required
                onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={INPUT} />
              <button type="submit" disabled={loading} className="btn-violet w-full mt-4">
                {loading ? 'Отправляем...' : 'Получить код'}
              </button>
            </form>
          </>
        ) : (
          <>
            <button type="button" onClick={changeEmail} aria-label="Назад" className="-ml-2.5 mb-4 flex items-center justify-center rounded-xl hover:bg-card">
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-[32px] leading-tight">Код из письма</h1>
            <p className="text-muted-foreground mt-1.5 mb-8 break-words">Отправили код на {email}</p>
            {alert}
            <form onSubmit={(e) => { e.preventDefault(); void verifyCode() }}>
              <label htmlFor="code" className={LABEL}>Код подтверждения</label>
              <input id="code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} required maxLength={8} autoFocus
                onChange={(e) => setCode(e.target.value)} placeholder="00000000"
                className={`${INPUT} text-center text-xl tracking-[0.3em] font-semibold`} />
              <button type="submit" disabled={loading} className="btn-violet w-full mt-4">
                {loading ? 'Проверяем...' : 'Войти'}
              </button>
              <button type="button" onClick={() => void sendCode()} disabled={loading || wait > 0}
                className="w-full mt-4 font-medium text-primary disabled:text-muted-foreground">
                {wait > 0 ? `Отправить ещё раз через ${wait} с` : 'Отправить код ещё раз'}
              </button>
              <button type="button" onClick={changeEmail} className="w-full text-muted-foreground hover:text-foreground">Изменить email</button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}
