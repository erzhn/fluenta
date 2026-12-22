import { aiRoute, askText, HttpError, type AIMessage } from '@/lib/server/ai'
import { isRecord } from '@/lib/server/json'
import { SCENARIOS } from '@/lib/roleplay-scenarios'

const MAX_HISTORY = 20
const MAX_MESSAGE = 5000

const PROMPTS = {
  conversation: `You are Zhan, a friendly AI companion for English practice. Chat naturally with the user on any topic they bring up. Be warm, curious, funny. Ask follow-up questions. Keep responses conversational and under 3 sentences unless the topic really needs more.`,
  tutor: `You are Zhan, a friendly and encouraging AI English tutor for Russian speakers. Correct mistakes gently, explain grammar when needed and keep the conversation engaging. Keep responses concise. If the user writes in another language, respond in English but acknowledge what they said.
When you teach a useful new word, put it on its own line in exactly this format:
VOCAB: 'word' = 'перевод'
Add at most two VOCAB lines per answer.
When the user's last message has a mistake, show the most important one on its own line in exactly this format, and do not repeat the correction in the text:
FIX: 'wrong words' -> 'correct words' - короткое пояснение по-русски
Do not use emojis.`,
}

function parseHistory(raw: unknown): AIMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new HttpError(400, 'Invalid messages')
  return raw.slice(-MAX_HISTORY).map((m) => {
    if (!isRecord(m) || typeof m.content !== 'string' || !m.content.trim()) throw new HttpError(400, 'Invalid message')
    if (m.content.length > MAX_MESSAGE) throw new HttpError(400, 'Message too long')
    return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }
  })
}

export const POST = aiRoute(async (body) => {
  const history = parseHistory(body.messages)
  let system = body.mode === 'conversation' ? PROMPTS.conversation : PROMPTS.tutor
  if (body.scenarioId !== undefined) {
    const scenario = SCENARIOS.find((s) => s.id === body.scenarioId)
    if (!scenario) throw new HttpError(400, 'Unknown scenario')
    system = scenario.systemPrompt
  }
  const reply = await askText([{ role: 'system', content: system }, ...history], { maxTokens: 500, temperature: 0.7 })
  return { reply }
})
