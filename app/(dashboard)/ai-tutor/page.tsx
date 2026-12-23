'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ArrowUp, BookOpen, History, MessageCircle, Mic, MicOff, PenLine, RotateCcw, SquarePen, X, type LucideIcon,
} from 'lucide-react'
import { ChatMessage } from '@/components/ai-tutor/ChatMessage'
import { ChatHistory } from '@/components/ai-tutor/ChatHistory'
import { ScenarioPicker } from '@/components/ai-tutor/ScenarioPicker'
import { Zhan } from '@/components/Zhan'
import { useProfile } from '@/components/ProfileProvider'
import { toast } from '@/components/ui/Toast'
import { useSavedWords } from '@/hooks/useSavedWords'
import { ApiError, apiErrorMessage, postJSON } from '@/lib/api-client'
import { loadConversation, saveConversation } from '@/lib/chat-history'
import { toLevel } from '@/lib/levels'
import { SCENARIOS, type Scenario } from '@/lib/roleplay-scenarios'
import { startRecognition, type Recognition } from '@/lib/speech'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import type { Message } from '@/types'

type ChatMode = 'tutor' | 'conversation' | 'roleplay'

const MAX_INPUT = 2000

const MODES: { id: ChatMode; label: string }[] = [
  { id: 'tutor', label: 'Учёба' },
  { id: 'conversation', label: 'Разговор' },
  { id: 'roleplay', label: 'Ролевая игра' },
]

const ICON_BUTTON = 'w-11 h-11 flex items-center justify-center rounded-xl hover:bg-card transition-colors'

const STARTERS: Record<Exclude<ChatMode, 'roleplay'>, string[]> = {
  tutor: [
    "Hey! I'm Zhan, your personal English tutor. What would you like to practice today? We can work on conversation, grammar, vocabulary, pronunciation tips, or anything else!",
    "Hi there! I'm Zhan. Ready to improve your English? Tell me what you'd like to focus on today!",
    "Hello! I'm Zhan, your AI English coach. What shall we work on: speaking, grammar, or vocabulary?",
  ],
  conversation: [
    "Hey! I'm Zhan. Let's just chat. What's been happening in your life lately?",
    'Hello! Have you watched any good films or series recently?',
    'Hey! What are your plans for the weekend?',
    "Hi there! What's your favourite way to relax after a busy day?",
    'Hello! Tell me something interesting that happened to you this week.',
  ],
}

// label — что видит пользователь, text — что отправляется Zhan (по-английски, для практики)
const QUICK_STARTS: { icon: LucideIcon; label: string; text: string }[] = [
  { icon: MessageCircle, label: 'Свободный разговор',     text: "Let's have a conversation" },
  { icon: PenLine,       label: 'Проверь грамматику',     text: 'Check my grammar' },
  { icon: BookOpen,      label: 'Учи новые слова',        text: 'Teach me new vocabulary' },
  { icon: Mic,           label: 'Советы по произношению', text: 'Pronunciation tips' },
]

function createMessage(role: Message['role'], content: string): Message {
  return { id: crypto.randomUUID(), role, content, timestamp: new Date().toISOString() }
}

function starter(mode: Exclude<ChatMode, 'roleplay'>): Message {
  const options = STARTERS[mode]
  return { ...createMessage('assistant', options[Math.floor(Math.random() * options.length)]), mode }
}

/** Один открытый диалог. Новый объект на каждый чат: опоздавший ответ или запись узнают, что чат сменился. */
interface ChatSession { id: string | null; saving: Promise<void>; xpAwarded: boolean }

function newSession(id: string | null = null, xpAwarded = false): ChatSession {
  return { id, saving: Promise.resolve(), xpAwarded }
}

export default function AITutorPage() {
  return <Suspense><Chat /></Suspense>
}

function Chat() {
  const router = useRouter()
  const params = useSearchParams()
  const requestedChat = params.get('chat')
  const topic = params.get('topic')
  const { userId, profile } = useProfile()
  const savedWords = useSavedWords()

  const [mode, setMode] = useState<ChatMode>('tutor')
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [messages, setMessages] = useState<Message[]>(() => [starter('tutor')])
  const [input, setInput] = useState(topic ? `Explain the topic "${topic}" to me, please.` : '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<{ text: string; signIn?: boolean } | null>(null)
  const [listening, setListening] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  const session = useRef<ChatSession>(newSession())
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const recognition = useRef<Recognition | null>(null)

  useEffect(() => {
    const box = scrollRef.current
    box?.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
  }, [messages, loading, error])

  useEffect(() => () => recognition.current?.stop(), [])

  useEffect(() => {
    // Адрес уже открытого чата меняем мы сами после первого сохранения.
    if (!requestedChat || requestedChat === session.current.id) return
    let active = true
    loadConversation(requestedChat)
      .then((chat) => {
        if (!active) return
        const first = chat.messages[0]
        const savedScenario = SCENARIOS.find((s) => s.id === first?.scenarioId) ?? null
        session.current = newSession(chat.id, chat.messages.some((m, i) => i > 0 && m.role === 'assistant'))
        setMode(savedScenario ? 'roleplay' : first?.mode === 'conversation' ? 'conversation' : 'tutor')
        setScenario(savedScenario)
        setMessages(chat.messages)
        setError(chat.messages.at(-1)?.role === 'user' ? { text: 'Zhan не успел ответить на последнее сообщение.' } : null)
        setLoading(false)
      })
      .catch((e) => {
        console.error('[chat]', e)
        toast('Не удалось открыть диалог.', 'error')
      })
    return () => { active = false }
  }, [requestedChat])

  function startChat(nextMode: ChatMode, nextScenario: Scenario | null = null) {
    recognition.current?.stop()
    session.current = newSession()
    setMode(nextMode)
    setScenario(nextScenario)
    setMessages(nextScenario
      ? [{ ...createMessage('assistant', nextScenario.openingLine), mode: nextMode, scenarioId: nextScenario.id }]
      : nextMode === 'roleplay' ? [] : [starter(nextMode)])
    setInput('')
    setError(null)
    setLoading(false)
    if (requestedChat || topic) router.replace('/ai-tutor')
  }

  /** Записи одного диалога идут по очереди, иначе вторая создаст его копию. */
  function persist(chat: ChatSession, history: Message[], onError?: () => void) {
    if (!userId) return
    chat.saving = chat.saving.then(async () => {
      chat.id = await saveConversation(userId, chat.id, history)
      // С адресом диалога обновление страницы не теряет переписку.
      if (chat === session.current && params.get('chat') !== chat.id) window.history.replaceState(null, '', `/ai-tutor?chat=${chat.id}`)
    }).catch((e) => {
      console.error('[chat]', e)
      onError?.()
    })
  }

  async function requestReply(history: Message[]) {
    const chat = session.current
    setLoading(true)
    setError(null)
    let reply: string
    try {
      const data = await postJSON<{ reply: string }>('/api/ai/chat', {
        messages: history.map(({ role, content }) => ({ role, content })),
        mode,
        scenarioId: scenario?.id,
        level: toLevel(profile?.cefr_level),
      })
      reply = data.reply
    } catch (e) {
      if (chat === session.current) {
        setError({ text: apiErrorMessage(e), signIn: e instanceof ApiError && e.status === 401 })
        setLoading(false)
      }
      return
    }
    const next = [...history, createMessage('assistant', reply)]
    // Ответ сохраняется, даже если уже открыт другой чат.
    persist(chat, next, () => toast('Диалог не сохранился в истории.', 'error'))
    if (chat !== session.current) return
    setMessages(next)
    setLoading(false)
    if (!chat.xpAwarded) {
      chat.xpAwarded = true
      void awardXP(XP_REWARDS.AI_CONVERSATION)
    }
  }

  function send(content: string) {
    const text = content.trim()
    if (!text || loading) return
    const history = [...messages, createMessage('user', text)]
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    setMessages(history)
    persist(session.current, history)
    void requestReply(history)
  }

  function toggleListening() {
    if (listening) {
      recognition.current?.stop()
      setListening(false)
      return
    }
    // Распознанный текст попадает в поле ввода, чтобы его можно было поправить.
    recognition.current = startRecognition({
      onText: (transcript) => setInput(transcript.slice(0, MAX_INPUT)),
      onEnd: () => setListening(false),
    })
    setListening(recognition.current !== null)
  }

  const choosingScenario = mode === 'roleplay' && !scenario && !requestedChat
  const untouched = messages.length === 1 && !scenario

  return (
    <div className="-mx-4 -mt-4 sm:-mx-6 sm:-mt-6 flex flex-col overflow-hidden bg-background h-[calc(100%+3rem)] sm:h-[calc(100%+3.5rem)] md:h-[calc(100%+3rem)]">
      {/* ── Шапка ── */}
      <header className="shrink-0 px-4 sm:px-6 pt-3 pb-4 border-b border-border">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Zhan className="w-10" />
            <div className="min-w-0">
              <h1 className="text-lg leading-tight">Zhan</h1>
              <p className="text-muted-foreground text-sm truncate">{scenario ? scenario.title : 'AI-репетитор'}</p>
            </div>
          </div>

          <div role="group" aria-label="Режим" className="order-last md:order-none w-full md:w-auto grid grid-cols-[1fr_1fr_auto] md:grid-cols-3 bg-card rounded-2xl p-1">
            {MODES.map(({ id, label }) => (
              <button key={id} onClick={() => startChat(id)} aria-pressed={mode === id}
                className={`px-2 md:px-4 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  mode === id ? 'bg-background' : 'text-muted-foreground hover:text-foreground'
                }`}>
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center -mr-2.5">
            {scenario && (
              <button onClick={() => startChat('roleplay')} aria-label="Выбрать другой сценарий" title="Выбрать другой сценарий" className={ICON_BUTTON}>
                <X className="w-5 h-5" />
              </button>
            )}
            <button onClick={() => setHistoryOpen(true)} aria-label="История диалогов" title="История диалогов" className={ICON_BUTTON}>
              <History className="w-5 h-5" />
            </button>
            <button onClick={() => startChat(mode, scenario)} aria-label="Новый чат" title="Новый чат" className={ICON_BUTTON}>
              <SquarePen className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {choosingScenario ? (
        <ScenarioPicker onPick={(s) => startChat('roleplay', s)} />
      ) : (
        <>
          {/* ── Сообщения ── */}
          <div ref={scrollRef} aria-live="polite" className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 min-h-0">
            <div className="max-w-3xl mx-auto space-y-7">
            {messages.map((msg, i) => (
              <ChatMessage key={msg.id} message={msg} reply={messages[i + 1]} isSaved={savedWords.has}
                onToggleWord={(word, translation) => void savedWords.toggle({ word, translation })} />
            ))}

            {untouched && (
              <div className="flex flex-wrap gap-2 pl-11 sm:pl-12">
                {QUICK_STARTS.map(({ icon: Icon, label, text }) => (
                  <button key={text} onClick={() => send(text)}
                    className="flex items-center gap-2.5 text-left px-4 py-2.5 rounded-xl border-[1.5px] border-border hover:border-foreground font-medium transition-colors">
                    <Icon className="w-5 h-5 shrink-0 text-primary" />{label}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div role="status" className="flex gap-1.5 items-center">
                  <Zhan className="w-8 mr-2" />
                  <span className="sr-only">Zhan печатает</span>
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} animate={{ y: [0, -5, 0] }}
                      transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.15, ease: 'easeInOut' }}
                      className="w-2 h-2 bg-pen rounded-full" />
                  ))}
              </div>
            )}

            {error && (
              <div role="alert" className="flex flex-wrap items-center gap-3 px-5 py-2.5 rounded-xl bg-tint-coral text-on-coral">
                <span className="flex-1 min-w-40">{error.text}</span>
                {error.signIn && <Link href="/auth/login" className="font-semibold hover:underline">Войти</Link>}
                <button onClick={() => void requestReply(messages)} className="flex items-center gap-1.5 font-semibold hover:underline">
                  <RotateCcw className="w-3.5 h-3.5" />Повторить
                </button>
              </div>
            )}
            </div>
          </div>

          {/* ── Ввод ── */}
          <form onSubmit={(e) => { e.preventDefault(); send(input) }}
            className="shrink-0 border-t border-border px-4 sm:px-6 py-3">
            <div className="max-w-3xl mx-auto flex items-end gap-2">
              <textarea
                ref={textareaRef}
                aria-label="Сообщение"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send(input)
                  }
                }}
                placeholder={listening ? 'Слушаю...' : 'Пиши по-английски'}
                rows={1}
                maxLength={MAX_INPUT}
                className="flex-1 min-w-0 bg-card rounded-2xl px-3 sm:px-4 py-2.5 placeholder:text-muted-foreground text-base outline-none focus-visible:ring-2 focus-visible:ring-primary resize-none leading-relaxed"
              />
              <button type="button" onClick={toggleListening} disabled={loading}
                aria-label={listening ? 'Остановить запись' : 'Сказать голосом'} aria-pressed={listening}
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors disabled:opacity-40 ${
                  listening ? 'bg-tint-coral text-on-coral animate-pulse' : 'hover:bg-card'
                }`}>
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <button type="submit" disabled={!input.trim() || loading} aria-label="Отправить"
                className="w-11 h-11 rounded-full bg-primary-solid text-white flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-40 transition-opacity">
                <ArrowUp className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              <span className="hidden sm:inline">Новая строка: Shift+Enter. </span>Zhan может ошибаться.
            </p>
          </form>
        </>
      )}

      {historyOpen && userId && (
        <ChatHistory userId={userId} onClose={() => setHistoryOpen(false)}
          onPick={(id) => { setHistoryOpen(false); router.push(`/ai-tutor?chat=${id}`) }} />
      )}
    </div>
  )
}
