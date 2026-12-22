import { useSyncExternalStore } from 'react'

const noop = () => () => {}

/** false на сервере и при гидратации, затем true. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false)
}
