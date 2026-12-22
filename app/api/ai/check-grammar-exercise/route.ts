import { aiRoute, askJSON, text } from '@/lib/server/ai'

export const POST = aiRoute(async (body) => {
  const topic = text(body, 'topic', { min: 1, max: 200 })
  const exercise = text(body, 'exercise', { min: 1, max: 1000 })
  const correctAnswer = text(body, 'correctAnswer', { min: 1, max: 500 })
  const userAnswer = text(body, 'userAnswer', { min: 1, max: 500 })

  const result = await askJSON([{ role: 'user', content: `You are an English grammar teacher. Check the student's answer.

Grammar topic: ${topic}
Exercise: ${exercise}
Correct answer: ${correctAnswer}
Student's answer: ${userAnswer}

Rules:
- Minor spelling is OK if grammar structure is correct
- Accept paraphrases that use the same grammar structure
- Return JSON only

{"isCorrect": true, "feedback": "Brief feedback in Russian (1-2 sentences)", "explanation": "Grammar explanation in Russian if wrong (1 sentence)", "betterAnswer": "Ideal answer if student was wrong"}` },
  ], ['isCorrect', 'feedback'], { maxTokens: 400, temperature: 0.3 })
  return { ...result, isCorrect: result.isCorrect === true }
})
