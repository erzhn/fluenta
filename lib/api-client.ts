import { supabase } from './supabase'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const MESSAGES: Record<number, string> = {
  0: 'Нет связи с сервером. Проверь интернет и попробуй снова.',
  400: 'Не получилось обработать запрос. Проверь введённые данные.',
  401: 'Сессия закончилась. Войди снова.',
  429: 'Слишком много запросов. Подожди минуту.',
  503: 'AI сейчас недоступен. Попробуй позже.',
}

export function apiErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Что-то пошло не так. Попробуй ещё раз.'
}

/** POST к своему API. При любом сбое бросает ApiError с понятным текстом. */
export async function postJSON<T>(path: string, body: unknown): Promise<T> {
  // getSession() обновляет истёкший токен, и сервер получает свежую cookie.
  await supabase.auth.getSession()
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, MESSAGES[0])
  }
  if (!response.ok) {
    throw new ApiError(response.status, MESSAGES[response.status] ?? 'AI не ответил. Попробуй ещё раз.')
  }
  return response.json() as Promise<T>
}
