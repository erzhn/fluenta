'use client'

import { motion } from 'framer-motion'
import { Bookmark, Check } from 'lucide-react'
import { parseReply } from '@/lib/chat-format'
import type { Message } from '@/types'

interface ChatMessageProps {
  message: Message
  isSaved: (word: string) => boolean
  onToggleWord: (word: string, translation: string) => void
}

const WIDTH = 'max-w-[85%] sm:max-w-[70%]'

export function ChatMessage({ message, isSaved, onToggleWord }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const time = new Date(message.timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  const parts = isUser ? [] : parseReply(message.content)
  const text = parts.filter((p) => p.type === 'text' || p.type === 'note')

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
      className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
      <span className="sr-only">{isUser ? 'Ты' : 'Zhan'}, {time}</span>

      {/* Исправление стоит сразу под сообщением пользователя, поэтому прижато к его стороне. */}
      {parts.map((part, i) => part.type === 'fix' && (
        <div key={i} className={`${WIDTH} self-end bg-tint-coral rounded-3xl rounded-tr-md px-5 py-3.5 break-words`}>
          <p className="font-semibold">
            <s className="font-normal text-on-coral">{part.wrong}</s> <span className="text-success">{part.right}</span>
          </p>
          {part.note && <p className="text-sm text-on-coral mt-1">{part.note}</p>}
        </div>
      ))}

      {isUser && (
        <p className={`${WIDTH} bg-tint-blue rounded-3xl rounded-br-md px-5 py-3.5 whitespace-pre-wrap break-words`}>{message.content}</p>
      )}
      {text.length > 0 && (
        <div className={`${WIDTH} bg-card rounded-3xl rounded-bl-md px-5 py-3.5 space-y-2 break-words`}>
          {text.map((part, i) => (
            <p key={i} className={part.type === 'note' ? 'text-sm text-muted-foreground' : undefined}>{part.text}</p>
          ))}
        </div>
      )}

      {parts.map((part, i) => part.type === 'word' && (
        <div key={i} className={`${WIDTH} bg-tint-yellow rounded-3xl p-4 pl-5 flex flex-wrap items-center gap-x-5 gap-y-3`}>
          <div className="min-w-0">
            <p className="text-lg font-semibold break-words">{part.word}</p>
            <p className="text-sm text-on-yellow break-words">{part.translation}</p>
          </div>
          <button onClick={() => onToggleWord(part.word, part.translation)} aria-pressed={isSaved(part.word)}
            aria-label={isSaved(part.word) ? `Убрать «${part.word}» из словаря` : `Сохранить слово «${part.word}»`}
            className="inline-flex items-center gap-2 px-4 rounded-xl bg-background text-sm font-medium">
            {isSaved(part.word) ? <><Check className="w-4 h-4 text-success" />Сохранено</> : <><Bookmark className="w-4 h-4" />Сохранить слово</>}
          </button>
        </div>
      ))}
    </motion.div>
  )
}
