import { aiRoute, askJSON, HttpError, level, type AIMessage } from '@/lib/server/ai'
import { buildChatPrompt, composeReply, replyForModel } from '@/lib/server/chat-prompt'
import { isRecord } from '@/lib/server/json'
import { SCENARIOS } from '@/lib/roleplay-scenarios'

const MAX_HISTORY = 20
const MAX_MESSAGE = 5000

function parseHistory(raw: unknown): AIMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new HttpError(400, 'Invalid messages')
  return raw.slice(-MAX_HISTORY).map((m) => {
    if (!isRecord(m) || typeof m.content !== 'string' || !m.content.trim()) throw new HttpError(400, 'Invalid message')
    if (m.content.length > MAX_MESSAGE) throw new HttpError(400, 'Message too long')
    return m.role === 'assistant'
      ? { role: 'assistant', content: replyForModel(m.content) }
      : { role: 'user', content: m.content }
  })
}

export const POST = aiRoute(async (body) => {
  const history = parseHistory(body.messages)
  const scenario = body.scenarioId === undefined ? undefined : SCENARIOS.find((s) => s.id === body.scenarioId)
  if (body.scenarioId !== undefined && !scenario) throw new HttpError(400, 'Unknown scenario')
  const system = buildChatPrompt({ mode: String(body.mode), level: level(body, 'B1'), scenario: scenario?.systemPrompt })
  const lastMessage = history.at(-1)?.content ?? ''
  return askJSON([{ role: 'system', content: system }, ...history], ['reply'], { maxTokens: 800, temperature: 0.7 },
    (result) => ({ reply: composeReply(result, lastMessage) }))
})
