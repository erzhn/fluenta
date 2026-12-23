import { cleanExercise } from '@/lib/server/ai-content'
import { aiRoute, askJSON, HttpError, level, text } from '@/lib/server/ai'

const TYPES: Record<string, { task: string; blank: boolean }> = {
  'fill-in': {
    task: 'Write one sentence with exactly one blank ___ and the base form of the missing word in brackets after it. "correctAnswer" is only the missing words, not the whole sentence.',
    blank: true,
  },
  'transform': {
    task: 'Write one complete correct sentence without blanks. The instruction says how to rewrite it. "correctAnswer" is the whole rewritten sentence.',
    blank: false,
  },
  'error-correction': {
    task: 'Write one complete sentence without blanks that contains exactly one grammar mistake. The instruction asks to rewrite it without the mistake. "correctAnswer" is the whole corrected sentence.',
    blank: false,
  },
}

export const POST = aiRoute(async (body) => {
  const topic = text(body, 'topic', { min: 1, max: 200 })
  const lvl = level(body)
  const type = Object.hasOwn(TYPES, String(body.exerciseType)) ? TYPES[String(body.exerciseType)] : undefined
  if (!type) throw new HttpError(400, 'Invalid exerciseType')

  return askJSON([
    { role: 'system', content: 'You are an English grammar teacher. Return only valid JSON, no markdown.' },
    { role: 'user', content: `Create a unique grammar exercise for ${lvl} level on topic: ${topic}.
${type.task}
The sentence must give enough context for one clear answer. Before you reply, put the answer into the sentence and check that it is grammatical and matches the topic.

Return JSON:
{"exercise": "<the sentence>", "instruction": "<короткое задание на русском, обращение на «ты»>", "correctAnswer": "<the answer>", "hint": "<подсказка на русском, без самого ответа>", "explanation": "<правило на русском, 1-2 предложения>"}` },
  ], ['exercise', 'instruction', 'correctAnswer'], { maxTokens: 500, temperature: 0.8, careful: true },
  (result) => cleanExercise(result, type.blank))
})
