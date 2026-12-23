import type { ReactNode } from 'react'

/** Заголовок раздела. */
export function PageHero({ title, subtitle, action, className = '' }: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={`flex items-start gap-4 mb-6 ${className}`}>
      <div className="min-w-0 flex-1">
        <h1 className="text-[32px] sm:text-[40px] leading-[1.08]">{title}</h1>
        {subtitle != null && <p className="text-muted-foreground mt-1.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
