import { cleanQuestions, QUESTION_RULES } from '@/lib/server/ai-content'
import { aiRoute, askJSON, level as parseLevel, text } from '@/lib/server/ai'

export const POST = aiRoute(async (body) => {
  const level = parseLevel(body)
  const topic = text(body, 'topic', { max: 200 })
  const topicLine = topic ? `Topic: "${topic}". ` : ''
  const prompt = `Generate an English reading text for level ${level} language learners. ${topicLine}
Return ONLY valid JSON:
{
  "title": "text title",
  "text": "2-4 paragraphs appropriate for the level",
  "highlightWords": ["word1","word2","word3","word4","word5"],
  "vocabulary": {"word1":"Russian translation","word2":"Russian translation","word3":"Russian translation","word4":"Russian translation","word5":"Russian translation"},
  "questions": [
    {"question":"<question>","options":["<option text>","<option text>","<option text>","<option text>"],"answer":"<text of the correct option>"}
  ]
}
Level: A1=very simple. A2=everyday topics. B1=intermediate. B2=semi-academic. C1=complex analytical.
highlightWords MUST appear exactly in the text, and every one of them needs a translation in vocabulary.
Write exactly 3 questions. They must genuinely test comprehension of the text.
${QUESTION_RULES}`

  return askJSON([{ role: 'user', content: prompt }], ['title', 'text', 'questions'], { maxTokens: 1400, temperature: 0.7, careful: true },
    (body) => ({ ...body, questions: cleanQuestions(body.questions) }))
})
