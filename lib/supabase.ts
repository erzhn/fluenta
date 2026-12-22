import { createBrowserClient } from '@supabase/ssr'

// Заглушки нужны, чтобы сборка не падала без переменных окружения.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
// Supabase называет публичный ключ по-разному: publishable (новый) или anon (старый). Подходит любой.
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'placeholder-anon-key'

/**
 * Клиент для браузера. Сессия хранится в cookie, поэтому её видят
 * proxy.ts, route handlers и /auth/callback.
 */
export const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
