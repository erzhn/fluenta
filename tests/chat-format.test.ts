import { describe, expect, it } from 'vitest'
import { applyFixes, fixesIn, parseReply } from '@/lib/chat-format'
import { latestFixes } from '@/lib/chat-history'
import { buildChatPrompt, composeReply, replyForModel } from '@/lib/server/chat-prompt'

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
  it('понимает правки и слова с лишней разметкой Markdown', () => {
    const reply = [
      '**FIX: “I go” → “I went” – прошедшее время глагола “to go”',
      '**FIX:** `films` → x',
      '- **FIX:** “films” → “film” (или “movies”) – согласование',
      'This sentence is *almost* perfect:', '> “I enjoy it.”', '---',
      '**VOCAB:**', "'cinema' = 'кинотеатр'", 'agree = согласен',
    ].join('\n')
    expect(parseReply(reply)).toEqual([
      { type: 'fix', wrong: 'I go', right: 'I went', note: 'прошедшее время глагола “to go”' },
      { type: 'note', text: 'films → x' },
      { type: 'fix', wrong: 'films', right: 'film', note: '(или “movies”) – согласование' },
      { type: 'text', text: 'This sentence is almost perfect:' },
      { type: 'text', text: '“I enjoy it.”' },
      { type: 'word', word: 'cinema', translation: 'кинотеатр' },
      { type: 'word', word: 'agree', translation: 'согласен' },
    ])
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
  it('ставит правки в любом порядке и с другим видом апострофа', () => {
    const { parts, rest } = applyFixes('He don’t know. She go home.', [fix('She go'), fix("He don't")])
    expect(parts.filter((p) => p.fix).map((p) => p.text)).toEqual(['He don’t', 'She go'])
    expect(rest).toEqual([])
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

it('каждый режим чата просит правки и знает уровень', () => {
  for (const options of [{ mode: 'tutor' }, { mode: 'conversation' }, { mode: 'roleplay', scenario: 'You are a waiter.' }]) {
    const prompt = buildChatPrompt({ ...options, level: 'B2' })
    expect(prompt).toContain('"fixes"')
    expect(prompt).toContain('B2')
  }
})

describe('composeReply', () => {
  const message = "Yesterday I go to the park. She don’t agree."
  const reply = composeReply({
    reply: 'Nice! Who did you go with?',
    fixes: [
      { wrong: 'I go', right: 'I went', note: 'вчера: нужен "Past Simple"' },
      { wrong: "She don't", right: "She doesn't", note: '' },
      { wrong: 'nothing like this', right: 'x', note: 'этого в сообщении нет' },
      { wrong: 'park', right: 'park', note: 'не изменилось' },
      { wrong: 'go', right: 'have gone', note: 'спорит с первой правкой' },
    ],
    words: [{ word: 'crowded', translation: 'многолюдный' }, { word: 'empty' }],
  }, message)

  it('собранный ответ разбирается сайтом без потерь', () => {
    expect(parseReply(reply)).toEqual([
      { type: 'fix', wrong: 'I go', right: 'I went', note: 'вчера: нужен Past Simple' },
      { type: 'fix', wrong: "She don't", right: "She doesn't", note: '' },
      { type: 'text', text: 'Nice! Who did you go with?' },
      { type: 'word', word: 'crowded', translation: 'многолюдный' },
    ])
    expect(applyFixes(message, fixesIn(reply)).rest).toEqual([])
    expect(replyForModel(reply)).toBe('Nice! Who did you go with?')
  })
  it('пустой ответ считается ошибкой', () => {
    expect(() => composeReply({ reply: ' ' }, 'hi')).toThrow()
  })
})
