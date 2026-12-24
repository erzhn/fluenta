import { aiRoute, askJSON, text } from '@/lib/server/ai'

const CRITERIA = ['fluency', 'lexical', 'grammar'] as const

// Модель видит только текст ответа, поэтому произношение не оценивается.
const SYSTEM = `You are an expert IELTS Speaking examiner. You get only the transcript of the answers, so score 3 criteria: Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, each from 1 to 9 (whole numbers only). Do not score pronunciation. Answers marked "(no answer)" lower the scores.
Return ONLY valid JSON in this exact format: {"fluency": N, "lexical": N, "grammar": N, "tips": ["совет 1", "совет 2", "совет 3"]}. Write the tips in Russian, informally (на «ты»), with short examples. Quote the student and give the improved version in English, explain in Russian.`

export const POST = aiRoute(async (body) => {
  const transcript = text(body, 'transcript', { min: 10, max: 8000 })
  return askJSON([
    { role: 'system', content: SYSTEM },
    { role: 'user', content: `IELTS Speaking transcript:\n${transcript}` },
  ], [...CRITERIA], { maxTokens: 600, temperature: 0.3 }, (result) => {
    const scores = CRITERIA.map((key) => Math.min(9, Math.max(1, Math.round(Number(result[key])))))
    if (scores.some(Number.isNaN)) throw new Error('AI scores are not numbers')
    const [fluency, lexical, grammar] = scores
    const band = Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 2) / 2
    return { fluency, lexical, grammar, band, tips: Array.isArray(result.tips) ? result.tips.map(String) : [] }
  })
})
