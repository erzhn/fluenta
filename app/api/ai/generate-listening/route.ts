import { cleanQuestions, QUESTION_RULES } from '@/lib/server/ai-content'
import { aiRoute, askJSON, level as parseLevel } from '@/lib/server/ai'

const TOPICS = ['daily routine', 'travel story', 'workplace conversation', 'news report', 'nature documentary', 'historical event', 'technology news', 'food and cooking', 'science discovery', 'city life']

export const POST = aiRoute(async (body) => {
  const level = parseLevel(body)
  const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)]
  const prompt = `Generate an English listening exercise for level ${level} about: ${topic}.
Return ONLY valid JSON:
{
  "title": "short title",
  "text": "the listening text (dialogue or monologue, 6-10 sentences)",
  "questions": [
    {"question":"<question>","options":["<option text>","<option text>","<option text>","<option text>"],"answer":"<text of the correct option>"}
  ]
}
Level guidelines: A1=very simple dialogue. A2=everyday situation. B1=slightly complex topic. B2=article/lecture excerpt. C1=complex discussion.
Write exactly 3 questions. All wrong options must be plausible. Questions must test comprehension, not memory.
${QUESTION_RULES}`

  return askJSON([{ role: 'user', content: prompt }], ['title', 'text', 'questions'], { maxTokens: 1000, temperature: 0.7, careful: true },
    (body) => ({ ...body, questions: cleanQuestions(body.questions) }))
})
