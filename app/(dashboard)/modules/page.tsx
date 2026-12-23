import { MODULE_COURSES } from '@/lib/server/course'
import { Modules } from './Modules'

export default function ModulesPage() {
  return <Modules lessonIds={Object.fromEntries(MODULE_COURSES.map((m) => [m.id, m.lessons.map((l) => l.id)]))} />
}
