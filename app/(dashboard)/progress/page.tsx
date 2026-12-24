import { PageTabs } from '@/components/ui/PageTabs'
import { COURSE } from '@/lib/server/course'
import { Overview } from './Overview'
import { WeekSummary } from './WeekSummary'

export default function ProgressPage() {
  return (
    <PageTabs tabs={[
      { id: 'all', label: 'Общий', content: <Overview course={COURSE} /> },
      { id: 'week', label: 'Итоги недели', content: <WeekSummary /> },
    ]} />
  )
}
