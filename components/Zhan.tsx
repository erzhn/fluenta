/** Zhan, лицо приложения: реплика с двумя глазами. Размер задаётся классом. */
export function Zhan({ className = 'w-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 50" aria-hidden className={`shrink-0 h-auto text-primary-solid ${className}`}>
      <path fill="currentColor" d="M16 0h16a16 16 0 0 1 16 16v13a16 16 0 0 1-16 16H9l-7.4 4.8A1 1 0 0 1 0 49V16A16 16 0 0 1 16 0Z" />
      <ellipse cx="17.5" cy="22" rx="3.2" ry="4.6" fill="#fff" />
      <ellipse cx="30.5" cy="22" rx="3.2" ry="4.6" fill="#fff" />
    </svg>
  )
}
