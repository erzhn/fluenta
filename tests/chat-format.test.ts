import { describe, expect, it } from 'vitest'
import { parseReply } from '@/lib/chat-format'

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
