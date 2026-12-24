import { toast } from '@/components/ui/Toast'

// ─── Озвучка ──────────────────────────────────────────────────────

const VOICES_TIMEOUT_MS = 1000

let cachedVoices: SpeechSynthesisVoice[] = []

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const ready = window.speechSynthesis.getVoices()
  if (ready.length) return Promise.resolve(ready)
  return new Promise((resolve) => {
    const finish = () => resolve(window.speechSynthesis.getVoices())
    window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true })
    // На некоторых устройствах голосов нет и событие не приходит.
    setTimeout(finish, VOICES_TIMEOUT_MS)
  })
}

function bestEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const american = voices.filter((v) => v.lang === 'en-US')
  return american.find((v) => v.name.toLowerCase().includes('female'))
    ?? american[0]
    ?? voices.find((v) => v.lang.startsWith('en-GB'))
    ?? voices.find((v) => v.lang.startsWith('en'))
}

let currentRequest = 0

/** Произносит текст. Промис завершается, когда речь закончилась или её прервали. */
export async function speak(
  text: string,
  options: { rate?: number; pitch?: number; onStart?: () => void; onEnd?: () => void } = {},
): Promise<void> {
  if (!('speechSynthesis' in window)) {
    toast('Этот браузер не умеет озвучивать текст.', 'info')
    options.onEnd?.()
    return
  }
  const request = ++currentRequest
  window.speechSynthesis.cancel()
  // Chrome иногда пропускает фразу, если начать её сразу после cancel().
  await new Promise((resolve) => setTimeout(resolve, 100))
  if (!cachedVoices.length) cachedVoices = await loadVoices()
  if (request !== currentRequest) {
    options.onEnd?.()
    return
  }

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-US'
  utterance.rate = options.rate ?? 1
  utterance.pitch = options.pitch ?? 1
  const voice = bestEnglishVoice(cachedVoices)
  if (voice) utterance.voice = voice
  if (options.onStart) utterance.onstart = options.onStart

  await new Promise<void>((resolve) => {
    utterance.onend = () => resolve()
    utterance.onerror = (e) => {
      if (e.error !== 'interrupted' && e.error !== 'canceled') console.warn('[speech]', e.error)
      resolve()
    }
    window.speechSynthesis.speak(utterance)
  })
  options.onEnd?.()
}

export function stopSpeaking() {
  currentRequest += 1
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

// ─── Распознавание речи ───────────────────────────────────────────

// Эти типы ещё не входят в стандартную библиотеку TypeScript.
interface RecognitionEvent {
  resultIndex: number
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>
}
export interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type RecognitionConstructor = new () => Recognition

function recognitionConstructor(): RecognitionConstructor | undefined {
  const w = window as Window & {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const ERROR_TEXT: Record<string, string> = {
  'not-allowed': 'Нет доступа к микрофону. Разреши его в настройках браузера.',
  'service-not-allowed': 'Нет доступа к микрофону. Разреши его в настройках браузера.',
  'audio-capture': 'Микрофон не найден.',
  'no-speech': 'Ничего не слышно. Попробуй ещё раз.',
  network: 'Распознавание речи недоступно без интернета.',
}

/**
 * Начинает слушать английскую речь. Если это невозможно, показывает причину и возвращает null.
 * @param onText получает весь распознанный текст: промежуточный, затем окончательный
 * @param continuous не останавливаться после первой паузы
 */
export function startRecognition({ onText, onEnd, continuous = false }: {
  onText: (transcript: string, isFinal: boolean) => void
  onEnd: () => void
  continuous?: boolean
}): Recognition | null {
  const Constructor = recognitionConstructor()
  if (!Constructor) {
    toast('Этот браузер не распознаёт речь. Попробуй Chrome или Edge.', 'info')
    return null
  }
  const recognition = new Constructor()
  recognition.lang = 'en-US'
  recognition.continuous = continuous
  recognition.interimResults = true
  recognition.onresult = (event) => {
    const results = Array.from(event.results)
    onText(results.map((r) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim(), results.every((r) => r.isFinal))
  }
  recognition.onerror = ({ error }) => {
    if (error !== 'aborted') toast(ERROR_TEXT[error] ?? 'Не удалось распознать речь.', 'error')
  }
  recognition.onend = onEnd
  recognition.start()
  return recognition
}

const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** Слова без знаков. Распознавание пишет числа цифрами: «7:00» вместо seven o'clock. */
function spokenWords(text: string): string[] {
  return text.toLowerCase()
    .replace(/\b(\d+):00\b/g, "$1 o'clock")
    .replace(/\b\d+\b/g, (n) => NUMBERS[Number(n)] ?? n)
    .replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean)
}

/** Какие слова образца прозвучали. */
export function diffWords(target: string, spoken: string): { word: string; ok: boolean }[] {
  const heard = spokenWords(spoken)
  return target.split(/\s+/)
    .map((word) => ({ word, key: spokenWords(word)[0] }))
    .filter(({ key }) => key)
    .map(({ word, key }) => ({ word, ok: heard.includes(key) }))
}

/** Доля слов образца, которые удалось распознать, в процентах. Повторы и порядок учитываются. */
export function matchScore(original: string, heard: string): number {
  const a = spokenWords(original)
  const b = spokenWords(heard)
  if (!a.length) return 0
  // Длина наибольшей общей подпоследовательности слов
  let row = new Array<number>(b.length + 1).fill(0)
  for (const word of a) {
    const next = [0]
    b.forEach((other, j) => next.push(word === other ? row[j] + 1 : Math.max(row[j + 1], next[j])))
    row = next
  }
  return Math.round((row[b.length] / a.length) * 100)
}
