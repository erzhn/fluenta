import { supabase } from './supabase'
import { addWords, saveCardState, wordKey } from './user-words'
import { VOCABULARY } from './vocabulary-data'

// Раньше слова хранились в браузере под этими ключами. Переносим их в базу один раз.
const SAVED_KEY = 'fluenta_sr_cards'
const PROGRESS_KEY = 'fluenta_vocab_srs'

function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}

export async function importLegacyWords(): Promise<void> {
  if (localStorage.getItem(SAVED_KEY) !== null) {
    const cards = read(SAVED_KEY)
    const words = (Array.isArray(cards) ? cards : [])
      .filter((c): c is { word: string; translation: string; example?: string } =>
        typeof c?.word === 'string' && typeof c?.translation === 'string')
      .map((c) => ({ word: c.word, translation: c.translation, context: c.example }))
    if (words.length) await addWords(words)
    localStorage.removeItem(SAVED_KEY)
  }

  if (localStorage.getItem(PROGRESS_KEY) !== null) {
    const states = (read(PROGRESS_KEY) ?? {}) as Record<string, { box?: unknown; nextReview?: unknown }>
    const { data, error } = await supabase.from('vocabulary').select('word')
    if (error) throw error
    const known = new Set(data.map((row) => wordKey(row.word)))
    for (const word of VOCABULARY) {
      const state = states[word.id]
      if (typeof state?.box !== 'number' || typeof state.nextReview !== 'string' || known.has(wordKey(word.word))) continue
      known.add(wordKey(word.word))
      await saveCardState({ ...word, context: word.example }, { box: state.box, nextReview: state.nextReview })
    }
    localStorage.removeItem(PROGRESS_KEY)
  }
}
