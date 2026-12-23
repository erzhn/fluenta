import { cleanItems } from '@/lib/server/ai-content'
import { aiRoute, askJSON, level as parseLevel, text } from '@/lib/server/ai'

export const POST = aiRoute(async (body) => {
  const essay = text(body, 'text', { min: 10, max: 5000 })
  const topic = text(body, 'topic', { max: 300 })
  const level = parseLevel(body, 'B1')
  const systemPrompt = `You are an expert English writing coach. The student's level is ${level}. They wrote about: ${topic || 'a general topic'}.
Analyze their writing and provide detailed feedback in Russian.

For each error found, categorize it:
- Grammar type (Present Perfect vs Past Simple, Articles, Prepositions, etc.)
- Severity (minor/major)

Return JSON:
{
  "overallScore": 75,
  "correctedText": "...",
  "summary": "Краткое резюме (1-2 предложения) на русском",
  "errors": [
    {
      "original": "I have went",
      "corrected": "I went / I have gone",
      "category": "Past Simple vs Present Perfect",
      "explanation": "Когда есть конкретное время (yesterday, last week) — используй Past Simple",
      "severity": "major"
    }
  ],
  "patterns": [
    "Ты часто путаешь Present Perfect и Past Simple",
    "Проблемы с артиклями a/the"
  ],
  "positives": [
    "Хорошее использование linking words",
    "Богатый словарный запас"
  ],
  "recommendation": "Порекомендуй конкретную тему для изучения"
}
List every mistake, up to 10, one entry per mistake, in the order they appear in the text. Copy "original" exactly from the text and keep it short: only the wrong words with a word or two around them. Every change in correctedText needs its own entry.
Write to the student informally (на «ты»). Return ONLY valid JSON, no markdown.`

  const result = await askJSON([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Student's writing:\n${essay}` },
  ], ['overallScore', 'summary'], { maxTokens: 2500, temperature: 0.3 })
  const errors = Array.isArray(result.errors) && result.errors.length
    ? cleanItems(result.errors, ['original', 'corrected', 'explanation']) : []
  return { correctedText: '', patterns: [], positives: [], recommendation: '', ...result, errors }
})
