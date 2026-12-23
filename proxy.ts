import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Разделы только для вошедших. Уроки открыты гостям, а неизвестный адрес получает обычную страницу 404.
// Список сверяет с папкой app/(dashboard) тест tests/server.test.ts.
const PRIVATE_PREFIXES = [
  '/achievements', '/ai-tutor', '/collocations', '/dashboard', '/dictation', '/grammar', '/idioms', '/ielts-speaking',
  '/level-test', '/listening', '/mini-stories', '/modules', '/my-plan', '/notes', '/phrasal-verbs', '/profile', '/progress',
  '/pronunciation', '/reading', '/reading-speed', '/sentence-builder', '/vocabulary', '/word-formation', '/writing',
]

export function isPublicPath(pathname: string): boolean {
  return !PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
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
