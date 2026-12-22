import { aiRoute, askJSON, HttpError, level, text } from '@/lib/server/ai'

const TYPES: Record<string, string> = {
  'fill-in': 'Fill in the blank sentence with the correct form',
  'transform': 'Transform the sentence according to the instruction',
  'error-correction': 'Find and correct the grammar mistake in the sentence',
}

export const POST = aiRoute(async (body) => {
  const topic = text(body, 'topic', { min: 1, max: 200 })
  const lvl = level(body)
  const type = TYPES[String(body.exerciseType)]
  if (!type) throw new HttpError(400, 'Invalid exerciseType')

  return askJSON([
    { role: 'system', content: 'You are an English grammar teacher. Return only valid JSON, no markdown.' },
    { role: 'user', content: `Create a unique grammar exercise for ${lvl} level on topic: ${topic}.
Type: ${type}

Return JSON:
{"exercise": "The exercise text (use ___ for blanks)", "instruction": "Brief instruction for the student in Russian", "correctAnswer": "The correct answer", "hint": "Optional hint in Russian", "explanation": "Grammar rule explanation in Russian (1-2 sentences)"}` },
  ], ['exercise', 'instruction', 'correctAnswer'], { maxTokens: 500, temperature: 0.9 })
})
