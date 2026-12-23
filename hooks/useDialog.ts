import { useEffect, useRef, useState } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/** Куда перейти по Tab, чтобы не выйти за пределы окна. null — браузер справится сам. */
export function wrapFocus<T>(items: T[], current: T | null, backwards: boolean): T | null {
  if (items.length === 0) return null
  const index = current === null ? -1 : items.indexOf(current)
  if (index < 0) return backwards ? items[items.length - 1] : items[0]
  if (backwards && index === 0) return items[items.length - 1]
  if (!backwards && index === items.length - 1) return items[0]
  return null
}

/**
 * Клавиатура в окне: фокус переходит внутрь и возвращается обратно после закрытия, Escape закрывает.
 * Вызывай в компоненте, который существует, только пока окно открыто.
 * @param modal false — окно не закрывает страницу, поэтому из него можно выйти по Tab
 */
export function useDialog<T extends HTMLElement>(onClose?: () => void, modal = true) {
  const ref = useRef<T>(null)
  const close = useRef(onClose)
  // Читаем при первом рендере: autoFocus внутри окна сработает раньше эффекта.
  const [opener] = useState(() => document.activeElement)

  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const dialog = ref.current
    const items = () => [...(dialog?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
      .filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'))
    if (dialog && !dialog.contains(document.activeElement)) items()[0]?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') { close.current?.(); return }
      if (event.key !== 'Tab' || !modal || !dialog) return
      const target = wrapFocus(items(), document.activeElement as HTMLElement | null, event.shiftKey)
      if (!target) return
      event.preventDefault()
      target.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [modal, opener])

  return ref
}
