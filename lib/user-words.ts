import { supabase } from './supabase'
import { reviewUpdate, type Rating } from './srs'
import { boxFromInterval, LEITNER_INTERVALS, type CardState } from './leitner'
import { localDate } from './date'
import { parseLocalDate } from './streak'
import type { VocabWord } from '@/types'

export interface NewWord { word: string; translation: string; context?: string }

export const wordKey = (word: string) => word.trim().toLowerCase()

async function requireUserId(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user) throw new Error('Not authenticated')
  return session.user.id
}

export async function listWords(): Promise<VocabWord[]> {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('vocabulary').select('*').eq('user_id', userId).order('created_at', { ascending: false })
  if (error) throw error
  return data as VocabWord[]
}

/** Добавляет слова в словарь. Уже сохранённые пропускает. Возвращает число новых. */
export async function addWords(words: NewWord[]): Promise<number> {
  const userId = await requireUserId()
  const { data, error } = await supabase.from('vocabulary').select('word').eq('user_id', userId)
  if (error) throw error
  const known = new Set(data.map((row) => wordKey(row.word)))
  const fresh = words.filter((w) => {
    const key = wordKey(w.word)
    if (!key || known.has(key)) return false
    known.add(key)
    return true
  })
  if (!fresh.length) return 0
  const { error: insertError } = await supabase.from('vocabulary').insert(
    fresh.map((w) => ({
      user_id: userId,
      word: w.word.trim(),
      translation: w.translation.trim(),
      context: w.context?.trim() || null,
    })),
  )
  if (insertError) throw insertError
  return fresh.length
}

export async function removeWord(word: string): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('vocabulary').delete().eq('user_id', userId).eq('word', word.trim())
  if (error) throw error
}

export async function reviewWord(word: VocabWord, rating: Rating): Promise<void> {
  const { error } = await supabase.from('vocabulary').update(reviewUpdate(word, rating)).eq('id', word.id)
  if (error) throw error
}

export function toCardState(row: VocabWord): CardState {
  return { box: boxFromInterval(row.interval, row.repetitions), nextReview: localDate(new Date(row.next_review)) }
}

/** Сохраняет результат карточки из встроенного набора. */
export async function saveCardState(word: NewWord, state: CardState): Promise<void> {
  const userId = await requireUserId()
  const fields = {
    interval: LEITNER_INTERVALS[state.box],
    repetitions: state.box,
    next_review: parseLocalDate(state.nextReview).toISOString(),
    last_reviewed: new Date().toISOString(),
  }
  const { data, error } = await supabase
    .from('vocabulary').update(fields).eq('user_id', userId).eq('word', word.word).select('id')
  if (error) throw error
  if (data.length) return
  const { error: insertError } = await supabase.from('vocabulary').insert({
    user_id: userId, word: word.word, translation: word.translation, context: word.context || null, ...fields,
  })
  if (insertError) throw insertError
}

/** Сколько слов пора повторить прямо сейчас. */
export async function countDueWords(): Promise<number> {
  const userId = await requireUserId()
  const { count, error } = await supabase
    .from('vocabulary').select('id', { count: 'exact', head: true })
    .eq('user_id', userId).lte('next_review', new Date().toISOString())
  if (error) throw error
  return count ?? 0
}
