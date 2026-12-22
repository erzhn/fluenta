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
    {"question":"...","options":["a","b","c","d"],"answer":"correct option"},
    {"question":"...","options":["a","b","c","d"],"answer":"correct option"},
    {"question":"...","options":["a","b","c","d"],"answer":"correct option"}
  ]
}
Level guidelines: A1=very simple dialogue. A2=everyday situation. B1=slightly complex topic. B2=article/lecture excerpt. C1=complex discussion.
All wrong options must be plausible. Questions must test comprehension, not memory.`

  return askJSON([{ role: 'user', content: prompt }], ['title', 'text', 'questions'], { maxTokens: 1000, temperature: 0.85 })
})
