import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Viewport } from '../viewport'

export const ViewportContext = createContext<Viewport | null>(null)

/** The canvas zoom, for things that keep one size on screen. */
export function useZoom(): number {
  const viewport = useContext(ViewportContext)
  if (!viewport) throw new Error('useZoom must be used inside the Canvas')
  return useSyncExternalStore(viewport.subscribe, () => viewport.getCamera().z)
}
