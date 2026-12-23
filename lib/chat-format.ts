export type ChatPart =
  | { type: 'text'; text: string }
  | { type: 'note'; text: string }
  | { type: 'word'; word: string; translation: string }
  | { type: 'fix'; wrong: string; right: string; note: string }

const QUOTED = `['"«“]([^"»”]+?)['"»”]`
const VOCAB = new RegExp(`^VOCAB:\\s*${QUOTED}\\s*=\\s*${QUOTED}`, 'i')
const FIX = new RegExp(`^FIX:\\s*${QUOTED}\\s*(?:->|→|=>)\\s*${QUOTED}\\s*(?:[-—–:]\\s*(.+))?$`, 'i')

/** Разбирает ответ Zhan: обычный текст, новые слова (VOCAB) и исправления (FIX). */
export function parseReply(content: string): ChatPart[] {
  const parts: ChatPart[] = []
  for (const raw of content.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const word = VOCAB.exec(line)
    const fix = FIX.exec(line)
    if (word) parts.push({ type: 'word', word: word[1], translation: word[2] })
    else if (fix) parts.push({ type: 'fix', wrong: fix[1], right: fix[2], note: fix[3] ?? '' })
    else if (/^(RU|PRON|VOCAB|FIX):/i.test(line)) parts.push({ type: 'note', text: line.replace(/^\w+:\s*/, '') })
    else parts.push({ type: 'text', text: line })
  }
  return parts
}

export type Fix = Extract<ChatPart, { type: 'fix' }>

export function fixesIn(reply: string): Fix[] {
  return parseReply(reply).filter((p): p is Fix => p.type === 'fix')
}

export interface PhrasePart { text: string; fix?: Fix }

/** Накладывает правки на фразу пользователя. rest: правки, которых в тексте нет дословно. */
export function applyFixes(text: string, fixes: Fix[]): { parts: PhrasePart[]; rest: Fix[] } {
  let parts: PhrasePart[] = [{ text }]
  const rest: Fix[] = []
  for (const fix of fixes) {
    // Только целые слова: правка «a» не должна попасть внутрь «am».
    const escaped = fix.wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu')
    const at = parts.findIndex((p) => !p.fix && pattern.test(p.text))
    if (at === -1) { rest.push(fix); continue }
    const source = parts[at].text
    const start = source.search(pattern)
    const end = start + fix.wrong.length
    const pieces: PhrasePart[] = [{ text: source.slice(0, start) }, { text: source.slice(start, end), fix }, { text: source.slice(end) }]
    parts = [...parts.slice(0, at), ...pieces.filter((p) => p.text), ...parts.slice(at + 1)]
  }
  return { parts, rest }
}
