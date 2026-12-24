// Черновик привязан к аккаунту: на общем компьютере его не увидит другой ученик.
const draftKey = (userId: string | null, name: string) => `fluenta_draft_${userId ?? 'guest'}_${name}`

export function readDraft<T>(userId: string | null, name: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(draftKey(userId, name)) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function writeDraft(userId: string | null, name: string, value: unknown): void {
  try {
    localStorage.setItem(draftKey(userId, name), JSON.stringify(value))
  } catch (error) {
    // Хранилище переполнено или запрещено: писать можно, но черновик не сохранится.
    console.error('[draft]', error)
  }
}
