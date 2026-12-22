/** Полоса прогресса. value от 0 до 1. */
export function Progress({ value, label, className = '', track = 'bg-background' }: {
  value: number
  label: string
  className?: string
  /** Цвет дорожки: на белой странице нужен bg-card, на цветном блоке подходит белый. */
  track?: string
}) {
  const percent = Math.min(100, Math.round(value * 100))
  return (
    <span role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
      className={`block h-2 rounded-full overflow-hidden ${track} ${className}`}>
      <span className="block h-full rounded-full bg-primary-solid transition-[width] duration-700" style={{ width: `${percent}%` }} />
    </span>
  )
}
