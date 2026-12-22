import { useCallback, useEffect, useRef, useState } from 'react'
import { startRecognition, type Recognition } from '@/lib/speech'

/** Запись речи с распознаванием. После остановки onDone получает весь распознанный текст. */
export function useRecognition() {
  const [recording, setRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const session = useRef<{ recognition: Recognition; cancelled: boolean } | null>(null)

  const cancel = useCallback(() => {
    if (!session.current) return
    session.current.cancelled = true
    session.current.recognition.stop()
    session.current = null
  }, [])

  useEffect(() => cancel, [cancel])

  /** @returns false, если браузер не умеет распознавать речь */
  const start = useCallback((onDone: (text: string) => void, continuous = false): boolean => {
    cancel()
    let text = ''
    const recognition = startRecognition({
      continuous,
      onText: (next) => {
        if (current?.cancelled) return
        text = next
        setTranscript(next)
      },
      onEnd: () => {
        if (!current || current.cancelled) return
        session.current = null
        setRecording(false)
        onDone(text)
      },
    })
    const current = recognition && { recognition, cancelled: false }
    session.current = current
    setTranscript('')
    setRecording(current !== null)
    return current !== null
  }, [cancel])

  const stop = useCallback(() => session.current?.recognition.stop(), [])

  const reset = useCallback(() => {
    cancel()
    setRecording(false)
    setTranscript('')
  }, [cancel])

  return { recording, transcript, start, stop, reset }
}
