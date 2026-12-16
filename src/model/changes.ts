import type { CanvasDoc, Palette } from './types'

/**
 * A change names what it touches and the new value.
 * Options are lists of changes, so the camera and the preview read
 * everything they need from data, with no knowledge of a specific scene.
 */
export type Change =
  | { kind: 'palette'; setId: string; palette: Palette }
  | { kind: 'moon'; setId: string; moonUsesAccent: boolean }
  | { kind: 'journalMarker'; showNewestMarker: boolean }

/** Returns a new doc with the changes applied. Never mutates the input. */
export function applyChanges(doc: CanvasDoc, changes: readonly Change[]): CanvasDoc {
  let next = doc
  for (const c of changes) {
    switch (c.kind) {
      case 'palette':
        next = { ...next, sets: next.sets.map((s) => (s.id === c.setId ? { ...s, palette: c.palette } : s)) }
        break
      case 'moon':
        next = {
          ...next,
          sets: next.sets.map((s) => (s.id === c.setId ? { ...s, moonUsesAccent: c.moonUsesAccent } : s)),
        }
        break
      case 'journalMarker':
        next = { ...next, journal: { ...next.journal, showNewestMarker: c.showNewestMarker } }
        break
    }
  }
  return next
}

/** The canvas item ids a change visibly affects. The camera frames these. */
export function itemsForChange(c: Change): string[] {
  switch (c.kind) {
    case 'palette':
      return [`palette:${c.setId}`, `welcome:${c.setId}`]
    case 'moon':
      return [`welcome:${c.setId}`]
    case 'journalMarker':
      return ['journal']
  }
}

/**
 * Applies changes as a decision. Like applyChanges, but a palette that gets
 * replaced is kept as an earlier version on its set, so it is never lost.
 */
export function commitChanges(doc: CanvasDoc, changes: readonly Change[]): CanvasDoc {
  let next = doc
  for (const c of changes) {
    if (c.kind === 'palette') {
      next = {
        ...next,
        sets: next.sets.map((s) =>
          s.id === c.setId && s.palette.id !== c.palette.id ? { ...s, history: [s.palette, ...s.history] } : s,
        ),
      }
    }
    next = applyChanges(next, [c])
  }
  return next
}
