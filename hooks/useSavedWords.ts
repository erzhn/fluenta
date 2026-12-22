import { useCallback, useEffect, useState } from 'react'
import { addWords, listWords, removeWord, wordKey, type NewWord } from '@/lib/user-words'
import { toast } from '@/components/ui/Toast'

/** Какие слова уже в словаре пользователя, и переключатель «добавить / убрать». */
export function useSavedWords() {
  const [saved, setSaved] = useState<Set<string>>(new Set())

  useEffect(() => {
    let active = true
    listWords()
      .then((words) => { if (active) setSaved(new Set(words.map((w) => wordKey(w.word)))) })
      .catch((error) => console.error('[useSavedWords]', error))
    return () => { active = false }
  }, [])

  const has = useCallback((word: string) => saved.has(wordKey(word)), [saved])

  const toggle = useCallback(async (entry: NewWord) => {
    const key = wordKey(entry.word)
    const wasSaved = saved.has(key)
    try {
      if (wasSaved) await removeWord(entry.word)
      else await addWords([entry])
      setSaved((prev) => {
        const next = new Set(prev)
        if (wasSaved) next.delete(key)
        else next.add(key)
        return next
      })
      toast(wasSaved ? 'Убрано из словаря' : 'Добавлено в «Мои слова»', 'success')
    } catch (error) {
      console.error('[useSavedWords]', error)
      toast('Не удалось сохранить слово. Попробуй ещё раз.', 'error')
    }
  }, [saved])

  return { has, toggle }
}
