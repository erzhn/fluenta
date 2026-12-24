import { describe, expect, it } from 'vitest'
import { matchesAnswer, sameAnswer, shuffleOptions } from '@/lib/answers'
import { diffWords, matchScore } from '@/lib/speech'

describe('sameAnswer', () => {
  it.each([
    ["I'm", 'I am'], ['do not', "don't"], ['doesn’t', 'does not'], ['cannot', "can't"], ["won't", 'will not'],
    ['wouldnt', "wouldn't"], ['cant', "can't"], ["she's", 'she is'], ["she's", 'she has'], ["I'd", 'I would'], ["I'd", 'I had'],
    ['canceled', 'cancelled'], ['analyze', 'analyse'], ['apologize', 'apologise'], ['organization', 'organisation'],
    ['color', 'colour'], ['center', 'centre'], ['learnt', 'learned'], [' Went. ', 'went'],
  ])('%s = %s', (given, expected) => expect(sameAnswer(given, expected)).toBe(true))

  it.each([
    ['its', "it's"], ['were', "we're"], ['well', "we'll"], ['go', 'goes'], ['exercize', 'exercise'], ['price', 'prize'],
    ['did not', "doesn't"], ['four', 'for'], ['', 'a'],
  ])('%s ≠ %s', (given, expected) => expect(sameAnswer(given, expected)).toBe(false))
})

it('принимает любой из допустимых ответов', () => {
  const exercise = { answer: 'if', accept: ['whether'] }
  expect(matchesAnswer('Whether', exercise)).toBe(true)
  expect(matchesAnswer('that', exercise)).toBe(false)
  expect(matchesAnswer('ago', { answer: 'ago' })).toBe(true)
})

it('перемешивает варианты, но «All of the above» остаётся последним', () => {
  const options = ['a', 'b', 'c', 'All of the above']
  const first = new Set<string>()
  for (let i = 0; i < 200; i++) {
    const order = shuffleOptions(options)
    expect([...order].sort()).toEqual([...options].sort())
    expect(order.at(-1)).toBe('All of the above')
    first.add(order[0])
  }
  expect(first.size).toBe(3)
  expect(options).toEqual(['a', 'b', 'c', 'All of the above'])
})

it('произношение: число цифрами засчитывается как слово', () => {
  expect(matchScore("I wake up at seven o'clock", 'I wake up at 7:00')).toBe(100)
  expect(matchScore("isn't it", 'isn’t it')).toBe(100)
  expect(diffWords('Amazing — at seven!', 'at 7')).toEqual([
    { word: 'Amazing', ok: false }, { word: 'at', ok: true }, { word: 'seven!', ok: true },
  ])
})
