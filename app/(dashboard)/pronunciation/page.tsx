'use client'

import { WithLevel } from '@/components/WithLevel'
import { PageTabs } from '@/components/ui/PageTabs'
import { Trainer } from './Trainer'
import { Phrases } from './Phrases'

export default function PronunciationPage() {
  return (
    <PageTabs tabs={[
      { id: 'trainer', label: 'Тренажёр', content: <WithLevel>{(level) => <Trainer startLevel={level} />}</WithLevel> },
      { id: 'phrases', label: 'Фразы', content: <WithLevel>{(level) => <Phrases startLevel={level} />}</WithLevel> },
    ]} />
  )
}
