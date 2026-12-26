import { Suspense } from 'react'
import { COURSE, MODULE_COURSES } from '@/lib/server/course'
import { Lessons, LessonsScreen } from './Lessons'

export default function LessonsPage() {
  const lists = { course: COURSE, modules: MODULE_COURSES }
  // Адрес с ?open= известен только в браузере, поэтому в HTML попадает обычный список.
  return (
    <Suspense fallback={<LessonsScreen {...lists} moduleId={null} openId={null} />}>
      <Lessons {...lists} />
    </Suspense>
  )
}
