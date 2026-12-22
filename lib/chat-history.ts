import { supabase } from './supabase'
import type { Message } from '@/types'

export interface Conversation { id: string; title: string; updated_at: string; messages: Message[] }
export type ConversationPreview = Omit<Conversation, 'messages'>

const TITLE_LENGTH = 60

/** Создаёт или обновляет диалог. Возвращает его id. */
export async function saveConversation(userId: string, id: string | null, messages: Message[]): Promise<string> {
  if (id) {
    const { error } = await supabase.from('ai_conversations').update({ messages }).eq('id', id)
    if (error) throw error
    return id
  }
  const title = messages.find((m) => m.role === 'user')?.content.slice(0, TITLE_LENGTH) || 'Новый чат'
  const { data, error } = await supabase
    .from('ai_conversations').insert({ user_id: userId, title, messages }).select('id').single()
  if (error) throw error
  return data.id
}

export async function listConversations(userId: string, limit = 20): Promise<ConversationPreview[]> {
  const { data, error } = await supabase
    .from('ai_conversations').select('id,title,updated_at')
    .eq('user_id', userId).order('updated_at', { ascending: false }).limit(limit)
  if (error) throw error
  return data
}

export async function loadConversation(id: string): Promise<Conversation> {
  const { data, error } = await supabase
    .from('ai_conversations').select('id,title,updated_at,messages').eq('id', id).single()
  if (error) throw error
  return data as Conversation
}
