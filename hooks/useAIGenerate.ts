import { useCallback, useState } from 'react'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { toast } from '@/components/ui/Toast'

/** Запрос к /api/ai/generate. При ошибке показывает уведомление и возвращает null. */
export function useAIGenerate() {
  const [loading, setLoading] = useState(false)

  const generate = useCallback(async <T,>(type: string, context: string, level = 'B1'): Promise<T | null> => {
    setLoading(true)
    try {
      return await postJSON<T>('/api/ai/generate', { type, context, level })
    } catch (error) {
      toast(apiErrorMessage(error), 'error')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return { generate, loading }
}
