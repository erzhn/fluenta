import { COURSE, MODULE_COURSES } from '@/lib/server/course'
import { Notes } from './Notes'

export default function NotesPage() {
  const lessons = [...COURSE, ...MODULE_COURSES.flatMap((m) => m.lessons)]
  return <Notes titles={Object.fromEntries(lessons.map((l) => [l.id, l.title]))} />
}
