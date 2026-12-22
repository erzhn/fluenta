'use client'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'

const RESEND_SECONDS = 60
const INPUT = 'w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-[16px] outline-none focus:ring-2 focus:ring-primary/40 transition-all'
const LABEL = 'block text-xs font-semibold text-muted-foreground mb-2'
const SUBMIT = 'btn-violet w-full mt-2 py-3 text-[15px] disabled:opacity-65'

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

  return (
    <main className="min-h-dvh bg-background flex items-center justify-center p-4">
      <div className="card-clean w-full max-w-sm p-6 sm:p-8">
        <div className="w-11 h-11 rounded-[12px] bg-primary-solid flex items-center justify-center text-white font-bold text-xl mx-auto mb-6">
          F
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground text-center mb-1">Войти в Fluenta</h1>
        <p className="text-sm text-muted-foreground text-center mb-6 break-words">
          {step === 'email' ? 'Учи английский с AI-репетитором' : `Код отправлен на ${email}`}
        </p>

        {error && (
          <div role="alert" className="mb-4 px-4 py-3 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div>
        )}

        {step === 'email' ? (
          <form onSubmit={(e) => { e.preventDefault(); void sendCode() }} className="space-y-4">
            <div>
              <label htmlFor="email" className={LABEL}>Email</label>
              <input id="email" type="email" autoComplete="email" value={email} required
                onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" className={INPUT} />
            </div>
            <button type="submit" disabled={loading} className={SUBMIT}>
              {loading ? 'Отправляем...' : 'Получить код'}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); void verifyCode() }} className="space-y-4">
            <div>
              <label htmlFor="code" className={LABEL}>Код из письма</label>
              <input id="code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} required maxLength={8}
                onChange={(e) => setCode(e.target.value)} placeholder="12345678"
                className={`${INPUT} text-center tracking-[0.5rem] font-bold`} />
            </div>
            <button type="submit" disabled={loading} className={SUBMIT}>
              {loading ? 'Проверяем...' : 'Войти'}
            </button>
            <button type="button" onClick={() => void sendCode()} disabled={loading || wait > 0}
              className="w-full py-2 text-sm text-primary disabled:text-muted-foreground">
              {wait > 0 ? `Отправить ещё раз через ${wait} с` : 'Отправить код ещё раз'}
            </button>
            <button type="button" onClick={() => { setStep('email'); setCode(''); setError('') }}
              className="w-full py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Изменить email
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
