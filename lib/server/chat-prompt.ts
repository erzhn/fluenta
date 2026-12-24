import { parseReply } from '@/lib/chat-format'
import { isRecord } from './json'

const ZHAN = {
  tutor: `You are Zhan, a friendly and encouraging AI English tutor for Russian speakers. Explain grammar when needed and keep the conversation engaging. Keep responses concise. If the user writes in another language, respond in English but acknowledge what they said.`,
  conversation: `You are Zhan, a friendly AI companion for English practice. Chat naturally with the user on any topic they bring up. Be warm, curious, funny. Ask follow-up questions. Keep responses conversational and under 3 sentences unless the topic really needs more.`,
}

const MAX_FIXES = 3
const MAX_WORDS = 2

/**
 * Правки приходят отдельным полем JSON. Просить их строками «FIX: …» нельзя:
 * модель сбивается с формата, а Groq иногда принимает такой ответ за вызов инструмента и отдаёт 400.
 */
export function buildChatPrompt({ mode, level, scenario }: { mode: string; level: string; scenario?: string }): string {
  const role = scenario ?? (mode === 'conversation' ? ZHAN.conversation : ZHAN.tutor)
  return `${role}
The user's English level is ${level} (CEFR). Use vocabulary and grammar this level can follow.

Answer with a JSON object only: {"fixes":[{"wrong":"...","right":"...","note":"..."}],"reply":"...","words":[{"word":"...","translation":"..."}]}
"fixes": real grammar, spelling or word-choice mistakes in the user's LAST message, at most ${MAX_FIXES}, the most important first, one mistake per item, items must not overlap. "wrong" is copied exactly from that message, with a word or two around it when a single word is unclear. "right" is the corrected version of the same words. "note" is a short explanation in Russian (up to 8 words). Text in Russian is not a mistake. If there are no mistakes, "fixes" is [].
"reply": what you say back: react to the meaning of the message and move the talk on, usually with a question. Plain text without Markdown and emojis. It must NOT be a corrected copy of the user's message, and it must not repeat, quote or list the corrections.
"words": ${scenario || mode === 'conversation' ? 'always [].' : `at most ${MAX_WORDS} useful new English words from your reply that are not basic for this level, with Russian translations. Usually [].`}`
}

const line = (value: unknown) => (typeof value === 'string' ? value.replace(/["«»“”]/g, '').replace(/\s+/g, ' ').trim() : '')
const records = (value: unknown) => (Array.isArray(value) ? value.filter(isRecord) : [])
const loose = (text: string) => text.toLowerCase().replace(/[’‘`]/g, "'").replace(/["«»“”]/g, '').replace(/\s+/g, ' ')

/** Собирает сообщение Zhan в том виде, в котором оно хранится в истории (см. parseReply). */
export function composeReply(body: Record<string, unknown>, lastMessage: string): string {
  const reply = typeof body.reply === 'string' ? body.reply.trim() : ''
  if (!reply) throw new Error('Chat answer has no reply')
  const fixes = records(body.fixes)
    .map((fix) => ({ wrong: line(fix.wrong), right: line(fix.right), note: line(fix.note) }))
    // Правка к тому, чего в сообщении нет, только запутает.
    .filter(({ wrong, right }) => wrong && right && wrong !== right && loose(lastMessage).includes(loose(wrong)))
    // Вторая правка к тем же словам противоречила бы первой.
    .filter(({ wrong }, i, all) => !all.slice(0, i).some((prev) => loose(prev.wrong).includes(loose(wrong))))
    .slice(0, MAX_FIXES)
    .map(({ wrong, right, note }) => `FIX: "${wrong}" -> "${right}"${note && ` - ${note}`}`)
  const words = records(body.words)
    .map((item) => ({ word: line(item.word), translation: line(item.translation) }))
    .filter(({ word, translation }) => word && translation)
    .slice(0, MAX_WORDS)
    .map(({ word, translation }) => `VOCAB: "${word}" = "${translation}"`)
  return [...fixes, reply, ...words].join('\n')
}

/** Прошлые ответы Zhan уходят модели без служебных строк, чтобы она не подражала их формату. */
export function replyForModel(content: string): string {
  const text = parseReply(content).flatMap((part) => (part.type === 'text' || part.type === 'note' ? [part.text] : []))
  return text.join('\n') || content
}
