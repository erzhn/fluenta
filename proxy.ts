import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Уроки открыты гостям: прогресс без входа хранится в браузере.
const PUBLIC_PREFIXES = ['/auth', '/api', '/lessons']

export function isPublicPath(pathname: string): boolean {
  return pathname === '/' || PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

/**
 * Быстрая проверка по наличию cookie, без обращения к базе.
 * Данные защищают RLS и проверка пользователя в route handlers.
 */
export function proxy(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) return NextResponse.next()
  const hasSession = request.cookies.getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name) && c.value)
  if (hasSession) return NextResponse.next()
  return NextResponse.redirect(new URL('/auth/login', request.url))
}

export const config = {
  // Пропускаем служебные файлы Next.js и любые файлы с расширением.
  matcher: ['/((?!_next/|.*\\..*).*)'],
}
