export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Достаёт JSON-объект из ответа модели, даже если вокруг него есть текст или ```json. */
export function extractJSON(raw: string): Record<string, unknown> {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('AI answer has no JSON object')
  const parsed: unknown = JSON.parse(match[0])
  if (!isRecord(parsed)) throw new Error('AI answer is not an object')
  return parsed
}
