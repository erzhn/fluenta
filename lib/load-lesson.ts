import type { Lesson } from './lessons-data'

/** Загружает урок целиком: теорию, упражнения и тест. */
export async function loadLesson(id: string): Promise<Lesson> {
  const lessons = /^[abc][12]-/.test(id)
    ? (await import('./lessons-data')).LESSONS
    : (await import('./modules-data')).ALL_MODULE_LESSONS
  const lesson = lessons.find((l) => l.id === id)
  if (!lesson) throw new Error(`Урок ${id} не найден`)
  return lesson
}
