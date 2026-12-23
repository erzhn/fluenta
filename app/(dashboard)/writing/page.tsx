'use client'

import { WithLevel } from '@/components/WithLevel'
import { PageTabs } from '@/components/ui/PageTabs'
import { Essay } from './Essay'
import { Templates } from './Templates'

export default function WritingPage() {
  return (
    <PageTabs tabs={[
      { id: 'essay', label: 'Сочинение', content: <WithLevel>{(level) => <Essay startLevel={level} />}</WithLevel> },
      { id: 'templates', label: 'Шаблоны', content: <Templates /> },
    ]} />
  )
}
