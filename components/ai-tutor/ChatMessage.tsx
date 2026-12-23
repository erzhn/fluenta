'use client'

import { motion } from 'framer-motion'
import { Bookmark, Check } from 'lucide-react'
import { PenFix } from '@/components/ui/Pen'
import { Zhan } from '@/components/Zhan'
import { applyFixes, fixesIn, parseReply } from '@/lib/chat-format'
import type { Message } from '@/types'

interface ChatMessageProps {
  message: Message
  /** Ответ Zhan на это сообщение: из него берутся правки к фразе пользователя. */
  reply?: Message
  isSaved: (word: string) => boolean
  onToggleWord: (word: string, translation: string) => void
}

export function ChatMessage({ message, reply, isSaved, onToggleWord }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const time = new Date(message.timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <span className="sr-only">{isUser ? 'Ты' : 'Zhan'}, {time}</span>
      {isUser
        ? <UserPhrase text={message.content} reply={reply?.content ?? ''} />
        : <Reply content={message.content} isSaved={isSaved} onToggleWord={onToggleWord} />}
    </motion.div>
  )
}

/** Фраза пользователя, в которой Zhan правит ошибки прямо на месте. */
function UserPhrase({ text, reply }: { text: string; reply: string }) {
  const { parts, rest } = applyFixes(text, fixesIn(reply))
  const notes = parts.flatMap((p) => p.fix?.note ? [p.fix.note] : [])
  return (
    <div className="bg-tint-blue rounded-xl px-5 py-4 sm:px-6 sm:py-5 break-words">
      <p className="text-xl sm:text-2xl font-medium leading-relaxed tracking-[-0.025em] whitespace-pre-wrap">
        {parts.map((part, i) => part.fix
          ? <PenFix key={i} wrong={part.text} right={part.fix.right} />
          : <span key={i}>{part.text}</span>)}
      </p>
      {notes.map((note) => <p key={note} className="hand text-2xl mt-2">{note}</p>)}
      {/* Zhan процитировал фразу неточно: показываем правку отдельной строкой. */}
      {rest.map((fix) => (
        <div key={fix.wrong} className="mt-3">
          <p className="text-lg font-medium"><PenFix wrong={fix.wrong} right={fix.right} /></p>
          {fix.note && <p className="hand text-2xl mt-1">{fix.note}</p>}
        </div>
      ))}
    </div>
  )
}

function Reply({ content, isSaved, onToggleWord }: { content: string } & Pick<ChatMessageProps, 'isSaved' | 'onToggleWord'>) {
  const parts = parseReply(content).filter((p) => p.type !== 'fix')
  if (parts.length === 0) return null
  return (
    <div className="flex gap-3 sm:gap-4">
      <Zhan className="w-8 self-start" />
      <div className="flex-1 min-w-0 space-y-2.5 pt-1 text-[17px] leading-relaxed break-words">
        {parts.map((part, i) => part.type === 'word' ? (
          <div key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p><span className="marked text-xl font-semibold">{part.word}</span> <span className="ml-1.5 text-muted-foreground">{part.translation}</span></p>
            <button onClick={() => onToggleWord(part.word, part.translation)} aria-pressed={isSaved(part.word)}
              aria-label={isSaved(part.word) ? `Убрать «${part.word}» из словаря` : `Сохранить слово «${part.word}»`}
              className="inline-flex items-center gap-2 text-base font-semibold hover:underline underline-offset-4">
              {isSaved(part.word) ? <><Check className="w-4 h-4" />Сохранено</> : <><Bookmark className="w-4 h-4" />В словарь</>}
            </button>
          </div>
        ) : (
          <p key={i} className={part.type === 'note' ? 'text-muted-foreground' : undefined}>{part.text}</p>
        ))}
      </div>
    </div>
  )
}
