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
Keep errors to max 5 most important. Return ONLY valid JSON, no markdown.`

  const result = await askJSON([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Student's writing:\n${essay}` },
  ], ['overallScore', 'summary'], { maxTokens: 2000, temperature: 0.3 })
  return { correctedText: '', errors: [], patterns: [], positives: [], recommendation: '', ...result }
})
