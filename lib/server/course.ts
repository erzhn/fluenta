import { LESSONS, type Lesson, type LessonInfo } from '@/lib/lessons-data'
import { MODULES } from '@/lib/modules'
import { MODULE_LESSONS } from '@/lib/modules-data'

// Тексты уроков весят больше 700 КБ. Страницы получают от сервера только оглавление,
// а сам урок загружается, когда его открывают (lib/load-lesson.ts).
const info = ({ id, level, block, blockName, order, title, duration }: Lesson): LessonInfo =>
  ({ id, level, block, blockName, order, title, duration })

export const COURSE: LessonInfo[] = LESSONS.map(info)

export const MODULE_COURSES = MODULES.map(({ id }) => ({ id, lessons: MODULE_LESSONS[id].map(info) }))
