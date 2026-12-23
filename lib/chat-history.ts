import { fixesIn, type Fix } from './chat-format'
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

/** Последние правки Zhan из сохранённых диалогов, новые первыми, без повторов. */
export function latestFixes(conversations: Pick<Conversation, 'messages'>[], limit: number): Fix[] {
  const found = new Map<string, Fix>()
  for (const { messages } of conversations) {
    for (const message of [...messages].reverse()) {
      if (message.role !== 'assistant') continue
      for (const fix of fixesIn(message.content)) {
        const key = fix.wrong.toLowerCase()
        if (!found.has(key)) found.set(key, fix)
        if (found.size === limit) return [...found.values()]
      }
    }
  }
  return [...found.values()]
}

const RECENT_CONVERSATIONS = 5

export async function loadLatestFixes(userId: string, limit = 3): Promise<Fix[]> {
  const { data, error } = await supabase
    .from('ai_conversations').select('messages')
    .eq('user_id', userId).order('updated_at', { ascending: false }).limit(RECENT_CONVERSATIONS)
  if (error) throw error
  return latestFixes(data as Pick<Conversation, 'messages'>[], limit)
}
