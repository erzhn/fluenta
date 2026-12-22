import { PageTabs } from '@/components/ui/PageTabs'
import { Reference } from './Reference'
import { Practice } from './Practice'

export default function GrammarPage() {
  return (
    <PageTabs tabs={[
      { id: 'rules', label: 'Справочник', content: <Reference /> },
      { id: 'practice', label: 'Упражнения', content: <Practice /> },
    ]} />
  )
}
