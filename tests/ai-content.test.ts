import { afterEach, describe, expect, it, vi } from 'vitest'
import { askJSON, retryOnce, HttpError } from '@/lib/server/ai'
import { cleanExercise, cleanItems, cleanQuestion, cleanQuestions, cleanSentences } from '@/lib/server/ai-content'

describe('cleanQuestion', () => {
  const options = ['a) in a village', 'b) in a big city', 'c) in a suburb', 'd) in the countryside']
  const plain = ['in a village', 'in a big city', 'in a suburb', 'in the countryside']

  it('ключ-буква и метки вариантов: ответ совпадает с вариантом', () => {
    for (const answer of ['b', 'b)', 'B', 'b) in a big city', 'In a big city']) {
      expect(cleanQuestion({ question: 'Where?', options, answer })).toEqual({ question: 'Where?', options: plain, answer: 'in a big city' })
    }
  })
  it('артикль «a» остаётся ответом, а не номером варианта', () => {
    expect(cleanQuestion({ question: '___ cat', options: ['the', 'a', 'an'], answer: 'a' })?.answer).toBe('a')
  })
  it('вопрос без ключа среди вариантов или с повторами не показывается', () => {
    expect(cleanQuestion({ question: 'Q', options: ['x', 'y'], answer: 'z' })).toBeNull()
    expect(cleanQuestion({ question: 'Q', options: ['x', 'X'], answer: 'x' })).toBeNull()
    expect(cleanQuestion({ question: 'Q', options: ['x', 'y'], answer: 'd' })).toBeNull()
    expect(() => cleanQuestions([{ question: 'Q', options: ['x', 'y'], answer: 'z' }])).toThrow()
  })
})

it('задание должно соответствовать типу', () => {
  const blank = { exercise: 'I ___ (live) here.', correctAnswer: 'have lived' }
  expect(cleanExercise(blank, true)).toMatchObject(blank)
  expect(() => cleanExercise(blank, false)).toThrow()
  expect(() => cleanExercise({ exercise: 'He goes.', correctAnswer: 'He goes.' }, false)).toThrow()
})

it('задание с ответом в скобках не показывается', () => {
  // «bake» вместо «baked»: верный ответ сайт счёл бы ошибкой
  expect(() => cleanExercise({ exercise: 'I ___ a cake yesterday. (bake)', correctAnswer: 'bake' }, true)).toThrow()
  expect(() => cleanExercise({ exercise: 'She wants ___(a) new bicycle.', correctAnswer: 'A' }, true)).toThrow()
  expect(() => cleanExercise({ exercise: 'I ___ a cake yesterday. (bake)', correctAnswer: 'baked' }, true)).not.toThrow()
  expect(() => cleanExercise({ exercise: 'She wants ___ new bicycle.', correctAnswer: 'a' }, true)).not.toThrow()
})

it('подсказка с готовым ответом не показывается', () => {
  const exercise = { exercise: 'She ___ (have) finished it.', correctAnswer: 'has' }
  expect(cleanExercise({ ...exercise, hint: 'Для «she» используется «has».' }, true).hint).toBe('')
  expect(cleanExercise({ ...exercise, hint: 'Подумай о третьем лице (hash).' }, true).hint).toBe('Подумай о третьем лице (hash).')
  expect(cleanExercise(exercise, true).hint).toBe('')
})

it('в списках остаются только заполненные записи без повторов', () => {
  const good = { idiom: 'break the bank', meaning: 'стоить слишком дорого' }
  expect(cleanItems([good, { idiom: 'Break the bank', meaning: 'x' }, { idiom: 'y' }, null], ['idiom', 'meaning'])).toEqual([good])
  expect(() => cleanItems('нет', ['idiom'])).toThrow()
  expect(cleanSentences([{ words: ['She', 'gets up', 'early'], translation: 'Она рано встаёт' }])[0].words).toEqual(['She', 'gets', 'up', 'early'])
})

describe('повтор запроса к модели', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
  const answer = (content: string, status = 200) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status })

  it('негодный ответ запрашивается ещё раз', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchMock = vi.fn().mockResolvedValueOnce(answer('')).mockResolvedValueOnce(answer('{"tip":"ok"}'))
    vi.stubGlobal('fetch', fetchMock)
    await expect(askJSON([], ['tip'], { maxTokens: 10, temperature: 0 })).resolves.toEqual({ tip: 'ok' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
  it('лимит провайдера не повторяется и доходит до пользователя как 429', async () => {
    const fetchMock = vi.fn().mockResolvedValue(answer('', 429))
    vi.stubGlobal('fetch', fetchMock)
    await expect(askJSON([], ['tip'], { maxTokens: 10, temperature: 0 })).rejects.toMatchObject({ status: 429 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await expect(retryOnce(() => Promise.reject(new HttpError(400, 'x')))).rejects.toMatchObject({ status: 400 })
  })
})
