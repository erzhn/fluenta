import { isRecord } from './json'

/** Проверка заданий от модели: на экран попадает только то, на что можно ответить верно. */

export interface Question { question: string; options: string[]; answer: string }

/** Требования к вопросам с вариантами: общие для всех запросов к модели. */
export const QUESTION_RULES = 'Each question has exactly 4 options and exactly one correct option. Write options as plain text without letters or numbers. "answer" must repeat the text of the correct option word for word. Put the correct option in a different position each time. Before you answer, check every key against the text.'

const LETTERS = 'abcdefgh'
/** «b) », «(b) », «B. » в начале варианта */
const LABEL = /^\(?([a-h])[).:]\s*(?=\S)/i

const str = (value: unknown): string => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '')
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Модель часто нумерует варианты сама. Метки убираются, только если они есть у всех и идут по порядку. */
function withoutLabels(options: string[]): string[] {
  const labelled = options.every((option, i) => LABEL.exec(option)?.[1].toLowerCase() === LETTERS[i])
  return labelled ? options.map((option) => option.replace(LABEL, '').trim()) : options
}

/** Ключ приходит как текст варианта, как «b) текст» или просто как буква. */
function answerIndex(answer: string, raw: string[], options: string[]): number {
  for (const list of [raw, options]) {
    const at = list.findIndex((option) => same(option, answer))
    if (at !== -1) return at
  }
  const letter = /^\(?([a-h])[).:]?$/i.exec(answer)
  if (letter) {
    const at = LETTERS.indexOf(letter[1].toLowerCase())
    return at < options.length ? at : -1
  }
  const text = answer.replace(LABEL, '').trim()
  return options.findIndex((option) => same(option, text))
}

/** Приводит вопрос к виду, где ответ дословно совпадает с вариантом. Негодный вопрос даёт null. */
export function cleanQuestion(value: unknown): Question | null {
  if (!isRecord(value) || !Array.isArray(value.options)) return null
  const question = str(value.question)
  const raw = value.options.map(str)
  const options = withoutLabels(raw)
  const unique = new Set(options.map((option) => option.toLowerCase()))
  if (!question || options.length < 2 || options.some((option) => !option) || unique.size !== options.length) return null
  const index = answerIndex(str(value.answer), raw, options)
  return index === -1 ? null : { question, options, answer: options[index] }
}

export function cleanQuestions(value: unknown, min = 2): Question[] {
  const questions = (Array.isArray(value) ? value : []).flatMap((item) => cleanQuestion(item) ?? [])
  if (questions.length < min) throw new Error('AI questions have no usable answers')
  return questions
}

/** Оставляет записи, где заполнены все нужные поля, и убирает повторы по первому полю. */
export function cleanItems(value: unknown, keys: string[]): Record<string, unknown>[] {
  const seen = new Set<string>()
  const items = (Array.isArray(value) ? value : []).filter((item): item is Record<string, unknown> => {
    if (!isRecord(item) || keys.some((key) => !str(item[key]))) return false
    const id = str(item[keys[0]]).toLowerCase()
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
  if (!items.length) throw new Error(`AI list has no items with ${keys.join(', ')}`)
  return items
}

export function cleanStrings(value: unknown): string[] {
  const items = [...new Set((Array.isArray(value) ? value : []).map(str).filter(Boolean))]
  if (!items.length) throw new Error('AI list is empty')
  return items
}

/** Предложения для конструктора: каждое слово должно быть отдельной плиткой. */
export function cleanSentences(value: unknown): Record<string, unknown>[] {
  const items = (Array.isArray(value) ? value : []).flatMap((item) => {
    if (!isRecord(item) || !Array.isArray(item.words) || !str(item.translation)) return []
    const words = item.words.map(str).join(' ').split(/\s+/).filter(Boolean)
    return words.length < 3 ? [] : [{ ...item, words }]
  })
  if (!items.length) throw new Error('AI sentences are empty')
  return items
}

const BLANK = /_{2,}/

/** Требования к заданию с пропуском: общие для всех запросов к модели. */
export const BLANK_RULES = 'Write one sentence with exactly one blank ___. If the missing word is a form of a verb, adjective or noun, put its base form in brackets right after the blank and choose a sentence where the answer differs from the base form. If it is an article, preposition or modal verb, write no brackets. Never show the answer in the sentence.'

/** Если ответ совпал со словом в скобках, модель забыла поставить нужную форму или показала ответ. */
export function checkBlank(sentence: unknown, answer: unknown): void {
  if (!hasBlank(sentence)) throw new Error('AI exercise has no blank')
  const brackets = [...str(sentence).matchAll(/\(([^)]*)\)/g)].map((match) => match[1].trim())
  if (brackets.some((word) => same(word, str(answer)))) throw new Error('AI exercise shows its answer in brackets')
}

/** Есть ли в тексте эти слова целиком: «has» не находится внутри «hash». */
function mentions(text: string, phrase: string): boolean {
  const escaped = phrase.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  return escaped !== '' && new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(text)
}

/** Тип задания и его текст должны совпадать: пропуск нужен только там, где его заполняют. */
export function cleanExercise(body: Record<string, unknown>, needsBlank: boolean): Record<string, unknown> {
  const exercise = str(body.exercise)
  const correctAnswer = str(body.correctAnswer)
  if (needsBlank) checkBlank(exercise, correctAnswer)
  else if (hasBlank(exercise)) throw new Error('AI exercise does not match its type')
  if (same(exercise, correctAnswer)) throw new Error('AI exercise already shows the answer')
  // Модель иногда пишет в подсказке сам ответ. Без такой подсказки задание остаётся заданием.
  const hint = str(body.hint)
  return { ...body, exercise, correctAnswer, hint: mentions(hint, correctAnswer) ? '' : hint }
}

export function hasBlank(text: unknown): boolean {
  return BLANK.test(str(text))
}
