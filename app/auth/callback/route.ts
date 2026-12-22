import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createRouteClient } from '@/lib/server/supabase'

const OTP_TYPES: readonly string[] = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email']

function isOtpType(value: string | null): value is EmailOtpType {
  return value !== null && OTP_TYPES.includes(value)
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')

  // Токены в hash видит только браузер, поэтому их разбирает /auth/confirm.
  if (!code && !tokenHash) return NextResponse.redirect(new URL('/auth/confirm', origin))

  const supabase = await createRouteClient()
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : isOtpType(type)
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash!, type })
      : { error: new Error('Unknown OTP type') }

  if (error) {
    console.error('[auth/callback]', error.message)
    return NextResponse.redirect(new URL('/auth/login?error=link', origin))
  }
  return NextResponse.redirect(new URL('/dashboard', origin))
}
