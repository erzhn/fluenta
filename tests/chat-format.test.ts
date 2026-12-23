import { describe, expect, it } from 'vitest'
import { applyFixes, fixesIn, parseReply } from '@/lib/chat-format'
import { latestFixes } from '@/lib/chat-history'

describe('parseReply', () => {
  it('разбирает слово и исправление', () => {
    expect(parseReply("Great!\n\nFIX: 'I responsible' -> 'I'm responsible' - Не теряй глагол to be.\nVOCAB: 'deadline' = 'срок сдачи'")).toEqual([
      { type: 'text', text: 'Great!' },
      { type: 'fix', wrong: 'I responsible', right: "I'm responsible", note: 'Не теряй глагол to be.' },
      { type: 'word', word: 'deadline', translation: 'срок сдачи' },
    ])
  })
  it('исправление без пояснения и с двойными кавычками', () => {
    expect(parseReply('FIX: "He go" → "He goes"')).toEqual([{ type: 'fix', wrong: 'He go', right: 'He goes', note: '' }])
  })
  it('неверный формат показывает как текст и ничего не теряет', () => {
    expect(parseReply('VOCAB: deadline is a word')).toEqual([{ type: 'note', text: 'deadline is a word' }])
    expect(parseReply('Say: hello')).toEqual([{ type: 'text', text: 'Say: hello' }])
  })
})

describe('applyFixes', () => {
  const fix = (wrong: string, right = 'x') => ({ type: 'fix' as const, wrong, right, note: '' })

  it('ставит правку на место ошибки и сохраняет остальной текст', () => {
    const { parts, rest } = applyFixes('Yes, i responsible for it.', [fix('I responsible')])
    expect(parts.map((p) => p.text)).toEqual(['Yes, ', 'i responsible', ' for it.'])
    expect(parts[1].fix?.right).toBe('x')
    expect(rest).toEqual([])
  })
  it('не задевает часть другого слова и не падает на спецсимволах', () => {
    expect(applyFixes('I am a cat', [fix('a')]).parts.map((p) => p.text)).toEqual(['I am ', 'a', ' cat'])
    expect(applyFixes('Really (yes?', [fix('(yes?')]).rest).toEqual([])
  })
  it('правку, которой нет в тексте, отдаёт отдельно', () => {
    const { parts, rest } = applyFixes('Hello', [fix('Goodbye')])
    expect(parts).toEqual([{ text: 'Hello' }])
    expect(rest).toHaveLength(1)
  })
})

describe('latestFixes', () => {
  const chat = (...contents: string[]) => ({
    messages: contents.map((content, i) => ({ id: String(i), role: 'assistant' as const, content, timestamp: '' })),
  })
  it('берёт новые первыми, без повторов и не больше лимита', () => {
    const chats = [chat("FIX: 'a' -> 'b'", "FIX: 'c' -> 'd'"), chat("FIX: 'C' -> 'z'", "FIX: 'e' -> 'f'", "FIX: 'g' -> 'h'")]
    expect(latestFixes(chats, 3).map((f) => f.right)).toEqual(['d', 'b', 'h'])
    expect(fixesIn('Без правок')).toEqual([])
  })
})
