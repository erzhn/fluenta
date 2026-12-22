import { PageTabs } from '@/components/ui/PageTabs'
import { Overview } from './Overview'
import { WeekSummary } from './WeekSummary'

export default function ProgressPage() {
  return (
    <PageTabs tabs={[
      { id: 'all', label: 'Общий', content: <Overview /> },
      { id: 'week', label: 'Итоги недели', content: <WeekSummary /> },
    ]} />
  )
}
