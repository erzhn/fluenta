export type ChatPart =
  | { type: 'text'; text: string }
  | { type: 'note'; text: string }
  | { type: 'word'; word: string; translation: string }
  | { type: 'fix'; wrong: string; right: string; note: string }

const QUOTED = `['"«“‘]([^"»”]+?)['"»”’]`
const VOCAB = new RegExp(`^VOCAB:\\s*${QUOTED}\\s*(?:=|-|–|—)\\s*${QUOTED}`, 'i')
const FIX = new RegExp(`^FIX:\\s*${QUOTED}\\s*(?:->|→|=>)\\s*${QUOTED}(?=$|[\\s(,.;:–—-])(.*)$`, 'i')
/** Слово с переводом без метки VOCAB: 'cinema' = 'кинотеатр' или cinema = кинотеатр */
const BARE_WORD = /^['"“‘]?([a-z][a-z '’-]{0,40}?)['"”’]?\s*=\s*['"«“‘]?([а-яё][^='"»”’]*?)['"»”’]?$/i

/** Модель иногда добавляет Markdown, хотя её просят этого не делать. Снимает его с одной строки. */
function plain(raw: string): string {
  return raw.trim()
    .replace(/^(?:>\s*)+/, '')
    .replace(/^#{1,6}\s+/, '')
    .replace(/\*\*|__(?=\S)|(?<=\S)__|`/g, '')
    .replace(/(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])/g, '$1')
    .trim()
}

/** Разбирает ответ Zhan: обычный текст, новые слова (VOCAB) и исправления (FIX). */
export function parseReply(content: string): ChatPart[] {
  const parts: ChatPart[] = []
  for (const raw of content.split('\n')) {
    const line = plain(raw)
    if (!line || /^[-*_]{3,}$/.test(line)) continue
    // Метка может стоять в пункте списка: «- FIX: …», «1. FIX: …»
    const tagged = line.replace(/^(?:[-*•]|\d+[.)])\s+/, '')
    const word = VOCAB.exec(tagged) ?? BARE_WORD.exec(tagged)
    const fix = FIX.exec(tagged)
    if (word) parts.push({ type: 'word', word: word[1].trim(), translation: word[2].trim() })
    else if (fix) parts.push({ type: 'fix', wrong: fix[1], right: fix[2], note: fix[3].replace(/^[\s\-–—:,.;]+/, '').trim() })
    else if (/^(RU|PRON|VOCAB|FIX):/i.test(tagged)) {
      const text = tagged.replace(/^\w+:\s*/, '')
      if (text) parts.push({ type: 'note', text })
    } else parts.push({ type: 'text', text: line })
  }
  return parts
}

export type Fix = Extract<ChatPart, { type: 'fix' }>

export function fixesIn(reply: string): Fix[] {
  return parseReply(reply).filter((p): p is Fix => p.type === 'fix' && p.wrong.trim() !== p.right.trim())
}

export interface PhrasePart { text: string; fix?: Fix }

/** Накладывает правки на фразу пользователя. rest: правки, которых в тексте нет дословно. */
export function applyFixes(text: string, fixes: Fix[]): { parts: PhrasePart[]; rest: Fix[] } {
  let parts: PhrasePart[] = [{ text }]
  const rest: Fix[] = []
  for (const fix of fixes) {
    // Только целые слова: правка «a» не должна попасть внутрь «am». Вид апострофа и число пробелов не важны.
    const escaped = fix.wrong.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’‘`]/g, "['’‘`]").replace(/\s+/g, '\\s+')
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu')
    const at = escaped ? parts.findIndex((p) => !p.fix && pattern.test(p.text)) : -1
    const match = at === -1 ? null : pattern.exec(parts[at].text)
    if (!match) { rest.push(fix); continue }
    const source = parts[at].text
    const end = match.index + match[0].length
    const pieces: PhrasePart[] = [{ text: source.slice(0, match.index) }, { text: match[0], fix }, { text: source.slice(end) }]
    parts = [...parts.slice(0, at), ...pieces.filter((p) => p.text), ...parts.slice(at + 1)]
  }
  return { parts, rest }
}
