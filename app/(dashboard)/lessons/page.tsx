import { Suspense } from 'react'
import { COURSE, MODULE_COURSES } from '@/lib/server/course'
import { Lessons } from './Lessons'

export default function LessonsPage() {
  return <Suspense><Lessons course={COURSE} modules={MODULE_COURSES} /></Suspense>
}
