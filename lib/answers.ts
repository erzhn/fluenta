/** Британское и американское написание одного слова приводим к одному виду. */
const SPELLING: [RegExp, string][] = [
  [/\b(apolog|author|capital|categor|character|civil|colon|critic|custom|emphas|final|general|global|hospital|ideal|legal|local|maxim|memor|minim|mobil|modern|normal|optim|organ|penal|personal|priorit|public|real|recogn|social|special|stabil|standard|summar|symbol|sympath|util|visual)is(e|es|ed|er|ers|ing|ation|ations)\b/g, '$1iz$2'],
  [/\b(anal|catal|paral)ys(e|es|ed|er|ers|ing)\b/g, '$1yz$2'],
  [/\b(arm|behavi|col|endeav|fav|flav|harb|hon|hum|lab|neighb|rum|sav|vap)our/g, '$1or'],
  [/\b(cent|theat|lit|fib|met|kilomet|centimet|millimet)re(s?)\b/g, '$1er$2'],
  [/\b(cancel|counsel|fuel|label|level|marvel|model|quarrel|signal|total|travel)l(ed|er|ers|ing)\b/g, '$1$2'],
  [/\b(def|off|lic)ence/g, '$1ense'],
  [/\b(burn|dream|lean|learn|smell|spell|spoil)t\b/g, '$1ed'],
  [/\b(catal|dial|monol)ogue/g, '$1og'],
  [/\bpractis/g, 'practic'], [/\bgrey/g, 'gray'], [/\bprogramme(s?)\b/g, 'program$1'],
  [/\b(enrol|fulfil)(s?)\b/g, '$1l$2'], [/\b(judg|acknowledg)ement/g, '$1ment'],
  [/\bjewellery\b/g, 'jewelry'], [/\bageing\b/g, 'aging'], [/\bskilful/g, 'skillful'],
]

/** Пропущенный апостроф там, где без него нет другого слова: its и it's или were и we're не путаем. */
const LOST_APOSTROPHE: [RegExp, string][] = [
  [/\b(do|does|did|is|are|was|were|has|have|had|would|should|could|must|need)nt\b/g, "$1n't"],
  [/\b(ca|wo)nt\b/g, "$1n't"],
  [/\bim\b/g, "i'm"], [/\b(i|you|they)ve\b/g, "$1've"], [/\b(you|they)re\b/g, "$1're"],
]

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b|\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bshan't\b/g, 'shall not'],
  [/n't\b/g, ' not'], [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'],
]

function normalize(text: string): string {
  const clean = text.toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim()
  return [...LOST_APOSTROPHE, ...CONTRACTIONS, ...SPELLING].reduce((s, [from, to]) => s.replace(from, to), clean)
}

/** Все полные формы: 's бывает is и has, а 'd бывает would и had. */
function readings(text: string): string[] {
  const base = normalize(text)
  return [
    base,
    ...(/'s\b/.test(base) ? ['is', 'has'].map((verb) => base.replace(/'s\b/g, ` ${verb}`)) : []),
    ...(/'d\b/.test(base) ? ['would', 'had'].map((verb) => base.replace(/'d\b/g, ` ${verb}`)) : []),
  ]
}

/**
 * Регистр, пробелы, точка в конце, вид апострофа, краткие формы (I'm = I am)
 * и британское или американское написание не делают ответ ошибкой.
 */
export function sameAnswer(given: string, expected: string): boolean {
  const right = readings(expected)
  return readings(given).some((form) => right.includes(form))
}

/** Ответ верен, если совпал с основным или с любым из допустимых вариантов. */
export function matchesAnswer(given: string, exercise: { answer: string; accept?: string[] }): boolean {
  return [exercise.answer, ...(exercise.accept ?? [])].some((option) => sameAnswer(given, option))
}

/** Варианты вроде «All of the above» и «Both» имеют смысл только в конце списка. */
const LAST = /^(all (of (the above|them)|correct)|none of the above|both|both \S+ and \S+|neither)$/i

/** Перемешивает варианты, чтобы верный нельзя было угадать по месту. */
export function shuffleOptions(options: readonly string[], random: () => number = Math.random): string[] {
  const free = options.filter((option) => !LAST.test(option))
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[free[i], free[j]] = [free[j], free[i]]
  }
  return [...free, ...options.filter((option) => LAST.test(option))]
}

/** Сколько показывать «Правильно», прежде чем перейти к следующему вопросу. */
export const NEXT_AFTER_CORRECT = 1000
