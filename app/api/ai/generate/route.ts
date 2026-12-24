import { cleanItems, cleanQuestion, cleanSentences, cleanStrings, hasBlank } from '@/lib/server/ai-content'
import { aiRoute, askJSON, HttpError, level as parseLevel, text, type Body } from '@/lib/server/ai'

interface Kind {
  /** Главное поле ответа: без него ответ считается ошибкой. */
  field: string
  prompt: (context: string, level: string) => string
  /** Приводит главное поле к виду, годному для показа. */
  clean?: (value: unknown) => unknown
  careful?: boolean
}

// В запросах стоят описания полей, а не готовые примеры: пример модель возвращает как свой ответ.
const KINDS: Record<string, Kind> = {
  collocations: {
    field: 'collocations',
    prompt: (context) => `Generate 6 useful English collocations related to "${context}". Return JSON: {"collocations":[{"collocation":"<collocation>","translation":"<перевод на русский>","example":"<English sentence with it>","category":"<topic>"}]}`,
    clean: (value) => cleanItems(value, ['collocation', 'translation', 'example']),
  },
  idioms: {
    field: 'idioms',
    prompt: (context, level) => `Generate 4 real, widely used English idioms related to topic "${context}". "meaning" is the accurate figurative meaning in Russian, not a word-for-word translation. Return JSON: {"idioms":[{"idiom":"<idiom>","meaning":"<значение на русском>","example":"<English sentence with it>","level":"${level}"}]}`,
    clean: (value) => cleanItems(value, ['idiom', 'meaning', 'example']),
  },
  phrasal_verbs: {
    field: 'verbs',
    prompt: (context) => `Generate 5 real English phrasal verbs that people use when they talk about "${context}". A phrasal verb has its own meaning: do not give a plain verb with a preposition. "meaning" is the accurate meaning in Russian for the example. Return JSON: {"verbs":[{"verb":"<phrasal verb>","meaning":"<значение на русском>","example":"<English sentence with it>","category":"<topic>"}]}`,
    clean: (value) => cleanItems(value, ['verb', 'meaning', 'example']),
  },
  sentences: {
    field: 'sentences',
    prompt: (context, level) => `Generate 5 different correct English sentences of 5-10 words at CEFR level ${level} about "${context || 'everyday life'}". Each word is a separate item, in the right order. The word order must have only one correct variant. Return JSON: {"sentences":[{"words":["<word>","<word>","<word>"],"translation":"<перевод на русский>","level":"${level}"}]}`,
    clean: cleanSentences,
  },
  pronunciation_phrases: {
    field: 'phrases',
    prompt: (context, level) => `Generate 6 different English pronunciation practice phrases at level ${level} about "${context || 'everyday topics'}". Focus on sounds that are hard for Russian speakers. Return JSON: {"phrases":["<phrase>","<phrase>"]}`,
    clean: cleanStrings,
  },
  dictation_words: {
    field: 'words',
    prompt: (context, level) => `Generate 10 different English words appropriate for level ${level} dictation practice, related to "${context || 'common vocabulary'}". Return JSON: {"words":["<word>","<word>"]}`,
    clean: cleanStrings,
  },
  writing_template_section: {
    field: 'text',
    prompt: (context, level) => `Help write this section of an English text. Section: "${context}". Level: ${level}. Return a 2-3 sentence example in fluent English. Return JSON: {"text":"<example text>"}`,
  },
  note_summary: {
    field: 'summary',
    prompt: (context) => `Summarize and improve these English learning notes. Make it clearer and add 2 key takeaways. Write in the language of the notes. Notes: "${context}". Return JSON: {"summary":"<summary>","takeaways":["<takeaway>","<takeaway>"]}`,
  },
  progress_insight: {
    field: 'insight',
    prompt: (context) => `Based on these English learning stats: ${context}. Give a brief motivational insight in Russian (2-3 sentences, на «ты») with specific advice on what to focus on next. Do not use emojis. Return JSON: {"insight":"...", "focus":"..."}`,
  },
  weekly_analysis: {
    field: 'analysis',
    prompt: (context) => `Analyze these weekly English learning stats: ${context}. Write a brief analysis in Russian (3-4 sentences, на «ты») with specific praise and one improvement tip. Do not use emojis. Return JSON: {"analysis":"...", "tip":"..."}`,
  },
  daily_tip: {
    field: 'tip',
    prompt: (_context, level) => `Generate a practical English learning tip for a Russian-speaking level ${level} student. Make it actionable and specific, 1-2 short sentences in Russian (на «ты»). "example" is one short English sentence that shows the tip. Do not use emojis. Return JSON: {"tip":"<совет>", "example":"<English sentence>"}`,
  },
  vocabulary_example: {
    field: 'sentences',
    prompt: (context, level) => `Generate 2 natural example sentences for the English word "${context}" at CEFR level ${level}. Return JSON: {"sentences":["<sentence>","<sentence>"]}`,
    clean: cleanStrings,
  },
  grammar_exercise: {
    field: 'question',
    prompt: (context, level) => `Create one multiple-choice grammar exercise about "${context}" at level ${level}: a sentence with exactly one blank ___ and the base form in brackets. It has 4 different options and exactly one of them is correct. The sentence must contain a clue (time word or context) that makes the answer clear. Before you reply, put the answer into the sentence and check that it is grammatical, matches the topic and that every other option is wrong. "answer" repeats the correct option word for word. Return JSON: {"question":"<sentence with ___>","answer":"<correct option>","options":["<option>","<option>","<option>","<option>"],"explanation":"<почему этот ответ верный, на русском, 1-2 предложения>"}`,
    careful: true,
  },
  mini_story: {
    field: 'content',
    prompt: (context, level) => `Write a short engaging story (120-150 words) at level ${level} about "${context}". List 3-5 useful words from the story with Russian translations. Return JSON: {"title":"<title>","content":"<story>","vocabulary":[{"word":"<word>","meaning":"<перевод на русский>"}]}`,
  },
}

function parse(kind: Kind, body: Body): Body {
  if (kind === KINDS.grammar_exercise) {
    const question = cleanQuestion(body)
    if (!question || !hasBlank(question.question)) throw new Error('AI exercise has no usable answer')
    return { ...body, ...question }
  }
  return kind.clean ? { ...body, [kind.field]: kind.clean(body[kind.field]) } : body
}

export const POST = aiRoute(async (body) => {
  const type = String(body.type)
  if (!Object.hasOwn(KINDS, type)) throw new HttpError(400, 'Unknown type')
  const kind = KINDS[type]
  const context = text(body, 'context', { max: 600 })
  const level = parseLevel(body, 'B1')

  return askJSON([
    { role: 'system', content: 'You are an English teacher. Respond with valid JSON only. No markdown, no explanation, just JSON. Text in <angle brackets> describes what to write there.' },
    { role: 'user', content: kind.prompt(context, level) },
  ], [kind.field], { maxTokens: 900, temperature: 0.8, careful: kind.careful }, (result) => parse(kind, result))
})
