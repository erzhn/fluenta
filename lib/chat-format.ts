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
