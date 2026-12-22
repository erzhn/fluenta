'use client'

import { useEffect, useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { Spinner } from '@/components/ui/Spinner'
import { listConversations, type ConversationPreview } from '@/lib/chat-history'

export function ChatHistory({ userId, onPick, onClose }: {
  userId: string
  onPick: (id: string) => void
  onClose: () => void
}) {
  const [chats, setChats] = useState<ConversationPreview[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    listConversations(userId)
      .then((next) => { if (active) setChats(next) })
      .catch((error) => {
        console.error('[chat]', error)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [userId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="history-title" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-background flex flex-col">
        <div className="flex items-center justify-between px-5 py-3">
          <h2 id="history-title" className="text-xl">История диалогов</h2>
          <button autoFocus onClick={onClose} aria-label="Закрыть историю"
            className="w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {failed && <p role="alert" className="text-center text-muted-foreground text-sm py-12">Не удалось загрузить историю.</p>}
          {!failed && !chats && <Spinner />}
          {chats?.length === 0 && <p className="text-center text-muted-foreground text-sm py-12">Здесь появятся твои диалоги с Zhan.</p>}
          {chats?.map((chat) => (
            <button key={chat.id} onClick={() => onPick(chat.id)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-2xl text-left hover:bg-card transition-colors">
              <MessageCircle className="w-5 h-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium truncate">{chat.title}</span>
                <span className="block text-muted-foreground text-sm">
                  {new Date(chat.updated_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
