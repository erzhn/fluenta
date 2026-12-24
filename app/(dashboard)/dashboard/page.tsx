import { COURSE } from '@/lib/server/course'
import { Dashboard } from './Dashboard'

export default function DashboardPage() {
  return <Dashboard course={COURSE} />
}
