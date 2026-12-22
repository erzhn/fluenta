import { aiRoute, askJSON, text } from '@/lib/server/ai'

const SYSTEM = 'You are an expert IELTS Speaking examiner. Score the following transcript on 4 criteria (Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation) each on a scale of 1-9 (whole numbers only). Return ONLY valid JSON in this exact format: {"fluency": N, "lexical": N, "grammar": N, "pronunciation": N, "band": N, "tips": ["tip1", "tip2", "tip3"]} where band is the average of the 4 scores rounded to nearest 0.5.'

export const POST = aiRoute(async (body) => {
  const transcript = text(body, 'transcript', { min: 10, max: 8000 })
  return askJSON([
    { role: 'system', content: SYSTEM },
    { role: 'user', content: `IELTS Speaking transcript:\n${transcript}` },
  ], ['fluency', 'lexical', 'grammar', 'pronunciation', 'band'], { maxTokens: 500, temperature: 0.3 })
})
