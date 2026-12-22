/** Регистр, вид апострофа, лишние пробелы и точка в конце не делают ответ ошибкой. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim()
}

export function sameAnswer(given: string, expected: string): boolean {
  return normalize(given) === normalize(expected)
}

/** Сколько показывать «Правильно», прежде чем перейти к следующему вопросу. */
export const NEXT_AFTER_CORRECT = 1000
