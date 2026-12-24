import { sameAnswer } from '@/lib/answers'
import { aiRoute, askJSON, text } from '@/lib/server/ai'

export const POST = aiRoute(async (body) => {
  const topic = text(body, 'topic', { min: 1, max: 200 })
  const exercise = text(body, 'exercise', { min: 1, max: 1000 })
  const correctAnswer = text(body, 'correctAnswer', { min: 1, max: 500 })
  const userAnswer = text(body, 'userAnswer', { min: 1, max: 500 })

  // Дословно верный ответ не нужно отдавать модели: она может ошибиться.
  if (sameAnswer(userAnswer, correctAnswer)) return { isCorrect: true, feedback: 'Всё верно.' }

  const result = await askJSON([{ role: 'user', content: `You are an English grammar teacher. Check the student's answer.

Grammar topic: ${topic}
Exercise: ${exercise}
Sample answer: ${correctAnswer}
Student's answer: ${userAnswer}

Rules:
- Minor spelling is OK if grammar structure is correct
- Accept paraphrases that use the same grammar structure
- The sample answer may be only one of several right answers, or even wrong. Judge by English grammar and by the task
- Write to the student in Russian, informally (на «ты»)
- Return JSON only

{"isCorrect": true, "feedback": "Brief feedback in Russian (1-2 sentences)", "explanation": "Grammar explanation in Russian if wrong (1 sentence)", "betterAnswer": "Ideal answer if student was wrong"}` },
  ], ['isCorrect', 'feedback'], { maxTokens: 400, temperature: 0.2, careful: true })
  return { ...result, isCorrect: result.isCorrect === true }
})
