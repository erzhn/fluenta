import { PageTabs } from '@/components/ui/PageTabs'
import { Trainer } from './Trainer'
import { Phrases } from './Phrases'

export default function PronunciationPage() {
  return (
    <PageTabs tabs={[
      { id: 'trainer', label: 'Тренажёр', content: <Trainer /> },
      { id: 'phrases', label: 'Фразы', content: <Phrases /> },
    ]} />
  )
}
