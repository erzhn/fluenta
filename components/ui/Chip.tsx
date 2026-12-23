import type { ReactNode } from 'react'
import { LEVELS, type Level } from '@/lib/levels'

/** Кнопка выбора в ряду: раздел (тёмная) или уровень и тема (чернильная). */
export function Chip({ active, tone = 'blue', onClick, className = '', children }: {
  active: boolean
  tone?: 'blue' | 'dark'
  onClick: () => void
  className?: string
  children: ReactNode
}) {
  const on = tone === 'dark' ? 'bg-foreground text-background' : 'bg-primary-solid text-white'
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`shrink-0 whitespace-nowrap px-4 rounded-lg text-sm font-medium transition-colors ${
        active ? on : 'bg-card text-muted-foreground hover:text-foreground'
      } ${className}`}>
      {children}
    </button>
  )
}

/** Ряд кнопок, который на узком экране прокручивается вбок. */
export function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
      {children}
    </div>
  )
}

export function LevelTabs({ value, onChange }: { value: string; onChange: (level: Level) => void }) {
  return (
    <div role="group" aria-label="Уровень" className="grid grid-cols-5 gap-2">
      {LEVELS.map((level) => (
        <Chip key={level} active={value === level} onClick={() => onChange(level)} className="font-semibold !px-0">{level}</Chip>
      ))}
    </div>
  )
}
