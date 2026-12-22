'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  BookOpen, Drama, GraduationCap, History, MessageCircle, Mic, MicOff, PenLine, Plus, RotateCcw, Send, X,
  type LucideIcon,
} from 'lucide-react'
import { ChatMessage } from '@/components/ai-tutor/ChatMessage'
import { ChatHistory } from '@/components/ai-tutor/ChatHistory'
import { ScenarioPicker } from '@/components/ai-tutor/ScenarioPicker'
import { useProfile } from '@/components/ProfileProvider'
import { toast } from '@/components/ui/Toast'
import { useSavedWords } from '@/hooks/useSavedWords'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { loadConversation, saveConversation } from '@/lib/chat-history'
import type { Scenario } from '@/lib/roleplay-scenarios'
import { startRecognition, type Recognition } from '@/lib/speech'
import { awardXP, XP_REWARDS } from '@/lib/xp'
import type { Message } from '@/types'

type ChatMode = 'tutor' | 'conversation' | 'roleplay'

const MAX_INPUT = 2000

const MODES: { id: ChatMode; label: string; icon: LucideIcon }[] = [
  { id: 'tutor',        label: 'Учёба',        icon: GraduationCap },
  { id: 'conversation', label: 'Разговор',     icon: MessageCircle },
  { id: 'roleplay',     label: 'Ролевая игра', icon: Drama },
]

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
  return createMessage('assistant', options[Math.floor(Math.random() * options.length)])
}

export default function AITutorPage() {
  return <Suspense><Chat /></Suspense>
}

function Chat() {
  const router = useRouter()
  const params = useSearchParams()
  const requestedChat = params.get('chat')
  const topic = params.get('topic')
  const { userId } = useProfile()
  const savedWords = useSavedWords()

  const [mode, setMode] = useState<ChatMode>('tutor')
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [messages, setMessages] = useState<Message[]>(() => [starter('tutor')])
  const [input, setInput] = useState(topic ? `Explain the topic "${topic}" to me, please.` : '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [listening, setListening] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  const conversationId = useRef<string | null>(null)
  // Растёт при смене чата, чтобы опоздавший ответ не попал в новый диалог.
  const chatVersion = useRef(0)
  const xpAwarded = useRef(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const recognition = useRef<Recognition | null>(null)

  useEffect(() => {
    const box = scrollRef.current
    box?.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
  }, [messages, loading, error])

  useEffect(() => () => recognition.current?.stop(), [])

  useEffect(() => {
    if (!requestedChat) return
    let active = true
    loadConversation(requestedChat)
      .then((chat) => {
        if (!active) return
        chatVersion.current += 1
        conversationId.current = chat.id
        setMode('tutor')
        setScenario(null)
        setMessages(chat.messages)
        setError('')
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
    chatVersion.current += 1
    conversationId.current = null
    xpAwarded.current = false
    setMode(nextMode)
    setScenario(nextScenario)
    setMessages(nextScenario
      ? [createMessage('assistant', nextScenario.openingLine)]
      : nextMode === 'roleplay' ? [] : [starter(nextMode)])
    setInput('')
    setError('')
    setLoading(false)
    if (requestedChat || topic) router.replace('/ai-tutor')
  }

  async function requestReply(history: Message[]) {
    const version = chatVersion.current
    setLoading(true)
    setError('')
    let reply: string
    try {
      const data = await postJSON<{ reply: string }>('/api/ai/chat', {
        messages: history.map(({ role, content }) => ({ role, content })),
        mode,
        scenarioId: scenario?.id,
      })
      reply = data.reply
    } catch (e) {
      if (version === chatVersion.current) {
        setError(apiErrorMessage(e))
        setLoading(false)
      }
      return
    }
    if (version !== chatVersion.current) return

    const next = [...history, createMessage('assistant', reply)]
    setMessages(next)
    setLoading(false)
    if (!xpAwarded.current) {
      xpAwarded.current = true
      void awardXP(XP_REWARDS.AI_CONVERSATION)
    }
    if (!userId) return
    try {
      const id = await saveConversation(userId, conversationId.current, next)
      if (version === chatVersion.current) conversationId.current = id
    } catch (e) {
      console.error('[chat]', e)
      toast('Диалог не сохранился в истории.', 'error')
    }
  }

  function send(content: string) {
    const text = content.trim()
    if (!text || loading) return
    const history = [...messages, createMessage('user', text)]
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    setMessages(history)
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
      <div className="shrink-0 flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 sm:px-6 py-3 bg-card border-b border-border">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] flex items-center justify-center text-white">
            <GraduationCap className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h1 className="text-foreground font-semibold text-sm">Zhan</h1>
            <p className="text-muted-foreground text-xs truncate">{scenario ? scenario.title : 'AI-репетитор'}</p>
          </div>
        </div>

        <div className="order-last sm:order-none w-full sm:w-auto grid grid-cols-3 sm:flex bg-secondary rounded-xl p-1 gap-1">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => startChat(id)} aria-pressed={mode === id}
              className={`flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === id ? 'bg-primary-solid text-white' : 'text-muted-foreground hover:text-foreground'
              }`}>
              <Icon className="w-3.5 h-3.5 shrink-0" />{label}
            </button>
          ))}
        </div>

        <div className="flex items-center">
          <button onClick={() => setHistoryOpen(true)} aria-label="История диалогов" title="История диалогов"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
            <History className="w-4 h-4" />
          </button>
          <button onClick={() => startChat(mode, scenario)} aria-label="Новый чат" title="Новый чат"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
            <Plus className="w-5 h-5" />
          </button>
          {scenario && (
            <button onClick={() => startChat('roleplay')} aria-label="Выбрать другой сценарий" title="Выбрать другой сценарий"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {choosingScenario ? (
        <ScenarioPicker onPick={(s) => startChat('roleplay', s)} />
      ) : (
        <>
          {/* ── Сообщения ── */}
          <div ref={scrollRef} aria-live="polite" className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 min-h-0">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} isSaved={savedWords.has}
                onToggleWord={(word, translation) => void savedWords.toggle({ word, translation })} />
            ))}

            {untouched && (
              <div className="grid grid-cols-2 gap-2 max-w-md sm:ml-11">
                {QUICK_STARTS.map(({ icon: Icon, label, text }) => (
                  <button key={text} onClick={() => send(text)}
                    className="flex items-center gap-2 text-left px-3.5 py-3 rounded-xl bg-card border border-border hover:border-primary/40 text-muted-foreground hover:text-foreground text-xs transition-colors">
                    <Icon className="w-4 h-4 shrink-0 text-primary" strokeWidth={1.75} />{label}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div role="status" className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3.5 flex gap-1.5 items-center">
                  <span className="sr-only">Zhan печатает</span>
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} animate={{ y: [0, -5, 0] }}
                      transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.15, ease: 'easeInOut' }}
                      className="w-2 h-2 bg-muted-foreground rounded-full" />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl bg-destructive/10 text-destructive text-sm">
                <span className="flex-1 min-w-40">{error}</span>
                <button onClick={() => void requestReply(messages)} className="flex items-center gap-1.5 font-semibold hover:underline">
                  <RotateCcw className="w-3.5 h-3.5" />Повторить
                </button>
              </div>
            )}
          </div>

          {/* ── Ввод ── */}
          <form onSubmit={(e) => { e.preventDefault(); send(input) }}
            className="shrink-0 border-t border-border bg-card px-4 sm:px-6 pt-3 pb-3">
            <div className="flex items-end gap-2">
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
                placeholder={listening ? 'Слушаю...' : 'Напиши по-английски...'}
                rows={1}
                maxLength={MAX_INPUT}
                className="flex-1 min-w-0 bg-background border border-border focus:border-primary rounded-xl px-4 py-2.5 text-foreground placeholder:text-muted-foreground text-base sm:text-sm outline-none resize-none leading-relaxed transition-colors"
              />
              <button type="button" onClick={toggleListening} disabled={loading}
                aria-label={listening ? 'Остановить запись' : 'Сказать голосом'} aria-pressed={listening}
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors disabled:opacity-40 ${
                  listening ? 'bg-red-500/15 border-red-500/60 text-red-500 animate-pulse' : 'bg-background border-border text-muted-foreground hover:text-foreground'
                }`}>
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button type="submit" disabled={!input.trim() || loading} aria-label="Отправить"
                className="w-11 h-11 rounded-xl bg-primary-solid text-white flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-40 transition-opacity">
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground text-center mt-2">
              <span className="hidden sm:inline">Shift+Enter — новая строка. </span>Zhan может ошибаться.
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
