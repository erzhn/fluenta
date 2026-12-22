'use client'

import { Suspense, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

interface Tab { id: string; label: string; content: ReactNode }

function Tabs({ tabs }: { tabs: Tab[] }) {
  const pathname = usePathname()
  const requested = useSearchParams().get('tab')
  const current = tabs.find((t) => t.id === requested) ?? tabs[0]

  return (
    <div>
      <nav aria-label="Разделы страницы" className="flex justify-center mb-4">
        <div className="inline-flex gap-1 p-1 rounded-xl bg-secondary border border-border">
          {tabs.map((tab, i) => (
            <Link
              key={tab.id}
              href={i === 0 ? pathname : `${pathname}?tab=${tab.id}`}
              scroll={false}
              aria-current={tab === current ? 'page' : undefined}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === current ? 'bg-primary-solid text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </nav>
      <div key={current.id}>{current.content}</div>
    </div>
  )
}

/** Вкладки внутри страницы. Выбранная хранится в адресе: ?tab=… */
export function PageTabs(props: { tabs: Tab[] }) {
  return <Suspense><Tabs {...props} /></Suspense>
}
