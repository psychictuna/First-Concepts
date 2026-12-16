import { useSyncExternalStore } from 'react'
import { applyChanges, type Change } from './changes'
import { initialDoc } from './doc'
import type { CanvasDoc } from './types'

export interface AppState {
  /** What is saved. Only decisions write here. */
  doc: CanvasDoc
  /** Changes being previewed on top of the saved doc, or null. */
  preview: { changes: Change[] } | null
}

type Listener = () => void

function createStore(init: AppState) {
  let state = init
  const listeners = new Set<Listener>()
  return {
    get: () => state,
    set(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
      const patch = typeof update === 'function' ? update(state) : update
      state = { ...state, ...patch }
      listeners.forEach((l) => l())
    },
    subscribe(l: Listener) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
  }
}

export const store = createStore({ doc: initialDoc(), preview: null })

/** The doc as it should look on screen: saved content plus any preview. */
export function selectViewDoc(s: AppState): CanvasDoc {
  return s.preview ? applyChanges(s.doc, s.preview.changes) : s.doc
}

// Memoize the view doc so components get a stable reference between renders.
let lastState: AppState | null = null
let lastView: CanvasDoc | null = null
export function getViewDoc(): CanvasDoc {
  const s = store.get()
  if (s !== lastState) {
    lastState = s
    lastView = selectViewDoc(s)
  }
  return lastView!
}

export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()))
}

export function useViewDoc(): CanvasDoc {
  return useSyncExternalStore(store.subscribe, getViewDoc)
}
