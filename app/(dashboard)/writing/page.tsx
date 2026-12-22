import { PageTabs } from '@/components/ui/PageTabs'
import { Essay } from './Essay'
import { Templates } from './Templates'

export default function WritingPage() {
  return (
    <PageTabs tabs={[
      { id: 'essay', label: 'Сочинение', content: <Essay /> },
      { id: 'templates', label: 'Шаблоны', content: <Templates /> },
    ]} />
  )
}
