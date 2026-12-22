import { aiRoute, askJSON, HttpError, level as parseLevel, text } from '@/lib/server/ai'

const REQUIRED: Record<string, string[]> = {
  examples: ['examples'],
  exercise: ['sentence', 'answer'],
  explain: ['explanation'],
}

export const POST = aiRoute(async (body) => {
  const topic = text(body, 'topic', { min: 1, max: 200 })
  const level = parseLevel(body)
  const type = String(body.type)
  if (!REQUIRED[type]) throw new HttpError(400, 'Invalid type')

  const prompts: Record<string, string> = {
    examples: `Generate 4 fresh example sentences for the grammar topic "${topic}" at ${level} level.
Return ONLY valid JSON: {"examples":[{"english":"...","russian":"..."},{"english":"...","russian":"..."},{"english":"...","russian":"..."},{"english":"...","russian":"..."}]}
Make examples varied: different subjects, tenses, contexts. Level-appropriate vocabulary.`,

    exercise: `Create one fill-in-the-blank grammar exercise for "${topic}" at ${level} level.
Return ONLY valid JSON: {"sentence":"He ___ (go) to school every day.","answer":"goes","explanation":"Объяснение на русском языке почему именно этот ответ."}
Make the blank genuinely require knowledge of ${topic}.`,

    explain: `Explain the English grammar rule "${topic}" for a Russian speaker at ${level} level.
Return ONLY valid JSON: {"explanation":"Краткое объяснение на русском языке (2-3 предложения).","tip":"Один практический совет как запомнить или применить правило.","common_mistake":"Самая частая ошибка русскоязычных с этим правилом."}`,
  }

  return askJSON([{ role: 'user', content: prompts[type] }], REQUIRED[type], { maxTokens: 600, temperature: 0.7 })
})
