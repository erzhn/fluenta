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
      <nav aria-label="Разделы страницы" className="flex mb-6">
        <div className="inline-flex w-full sm:w-auto p-1 rounded-2xl bg-card">
          {tabs.map((tab, i) => (
            <Link
              key={tab.id}
              href={i === 0 ? pathname : `${pathname}?tab=${tab.id}`}
              scroll={false}
              aria-current={tab === current ? 'page' : undefined}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center px-4 sm:px-6 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                tab === current ? 'bg-background' : 'text-muted-foreground hover:text-foreground'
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
