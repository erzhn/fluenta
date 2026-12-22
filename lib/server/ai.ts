import { NextResponse } from 'next/server'
import { allowAIRequest } from './rate-limit'
import { createRouteClient } from './supabase'
import { extractJSON, isRecord } from './json'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b'
const TIMEOUT_MS = 25_000

// gpt-oss сначала рассуждает, и эти токены входят в общий лимит ответа.
const REASONING_RESERVE = 800
const REASONING_PARAMS = MODEL.startsWith('openai/gpt-oss')
  ? { reasoning_effort: 'low', include_reasoning: false }
  : {}

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const

export type Body = Record<string, unknown>
export interface AIMessage { role: 'system' | 'user' | 'assistant'; content: string }

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

/**
 * Обёртка для всех AI-роутов: вход, лимит запросов, ключ, разбор тела и ошибки.
 * Подробности сбоев провайдера остаются в логах и не уходят клиенту.
 */
export function aiRoute(handler: (body: Body) => Promise<unknown>) {
  return async function POST(request: Request) {
    try {
      const supabase = await createRouteClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new HttpError(401, 'Unauthorized')
      if (!(await allowAIRequest(supabase, user.id))) throw new HttpError(429, 'Too many requests')
      if (!process.env.GROQ_API_KEY) throw new HttpError(503, 'AI is not configured')

      const body: unknown = await request.json().catch(() => null)
      if (!isRecord(body)) throw new HttpError(400, 'Invalid request body')
      return NextResponse.json(await handler(body))
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error(`[ai] ${new URL(request.url).pathname}:`, error)
      return NextResponse.json({ error: 'AI request failed' }, { status: 502 })
    }
  }
}

/** Строковое поле тела запроса с ограничением длины. */
export function text(body: Body, key: string, { max, min = 0, fallback = '' }: { max: number; min?: number; fallback?: string }): string {
  const raw = body[key]
  const value = typeof raw === 'string' && raw.trim() ? raw.trim() : fallback
  if (value.length < min) throw new HttpError(400, `${key} is too short`)
  if (value.length > max) throw new HttpError(400, `${key} is too long`)
  return value
}

export function level(body: Body, fallback?: (typeof LEVELS)[number]): string {
  const value = body.level === undefined || body.level === '' ? fallback : body.level
  if (typeof value !== 'string' || !(LEVELS as readonly string[]).includes(value)) {
    throw new HttpError(400, 'Invalid level')
  }
  return value
}

interface AskOptions { maxTokens: number; temperature: number; json?: boolean }

export async function askText(messages: AIMessage[], { maxTokens, temperature, json }: AskOptions): Promise<string> {
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_completion_tokens: maxTokens + REASONING_RESERVE,
      temperature,
      ...REASONING_PARAMS,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Groq ${response.status}: ${(await response.text()).slice(0, 300)}`)
  const data = await response.json()
  const content: unknown = data.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) throw new Error('Groq returned an empty answer')
  return content
}

/** Запрашивает JSON и проверяет, что в ответе есть все обязательные поля. */
export async function askJSON(messages: AIMessage[], required: string[], options: AskOptions): Promise<Body> {
  const parsed = extractJSON(await askText(messages, { ...options, json: true }))
  const missing = required.filter((key) => {
    const value = parsed[key]
    return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)
  })
  if (missing.length) throw new Error(`AI answer misses: ${missing.join(', ')}`)
  return parsed
}
