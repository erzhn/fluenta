import { cleanItems, hasBlank } from '@/lib/server/ai-content'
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
Return ONLY valid JSON: {"sentence":"<one sentence with exactly one blank ___ and the base form in brackets>","answer":"<only the missing words>","explanation":"<Объяснение на русском, почему именно этот ответ>"}
The blank must genuinely require knowledge of ${topic}, and the context must allow one clear answer. Before you reply, put the answer into the sentence and check that it is grammatical and matches the rule.`,

    explain: `Explain the English grammar rule "${topic}" for a Russian speaker at ${level} level.
Return ONLY valid JSON: {"explanation":"Краткое объяснение на русском языке (2-3 предложения).","tip":"Один практический совет как запомнить или применить правило.","common_mistake":"Самая частая ошибка русскоязычных с этим правилом."}`,
  }

  return askJSON([{ role: 'user', content: prompts[type] }], REQUIRED[type], { maxTokens: 600, temperature: 0.7, careful: type === 'exercise' },
    (result) => {
      if (type === 'exercise' && !hasBlank(result.sentence)) throw new Error('AI exercise has no blank')
      return type === 'examples' ? { examples: cleanItems(result.examples, ['english', 'russian']) } : result
    })
})
