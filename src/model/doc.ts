import { ORIGINAL } from './palettes'
import type { CanvasDoc, DesignSet } from './types'

export const ORIGINAL_SET_ID = 'set-original'

export function makeSet(id: string, palette: DesignSet['palette']): DesignSet {
  return { id, palette, history: [], moonUsesAccent: false }
}

export function initialDoc(): CanvasDoc {
  return {
    sets: [makeSet(ORIGINAL_SET_ID, ORIGINAL)],
    inUseSetId: ORIGINAL_SET_ID,
    journal: { showNewestMarker: false },
  }
}

export function getSet(doc: CanvasDoc, setId: string): DesignSet | undefined {
  return doc.sets.find((s) => s.id === setId)
}

export function getInUseSet(doc: CanvasDoc): DesignSet {
  return getSet(doc, doc.inUseSetId) ?? doc.sets[0]!
}
