import type { CanvasDoc, PlacedItem, Rect, ZoneId } from './types'

export const SIZE = {
  palette: { w: 400, head: 40, base: 178, row: 40 },
  phone: { w: 300, h: 620 },
  zoneLabel: 36,
  zonePad: 40,
  setPad: 32,
  setLabel: 32,
  itemGap: 56,
  setGap: 40,
  zoneGap: 360,
} as const

export const ZONE_TITLES: Record<ZoneId, string> = {
  system: 'Design system',
  screens: 'Key screens',
}

export function paletteHeight(rows: number): number {
  return SIZE.palette.head + SIZE.palette.base + rows * SIZE.palette.row
}

/**
 * Pure layout: the same input always gives the same rects.
 * reserveRows lets a palette card keep room for the longest palette it may
 * preview, so switching options never resizes it.
 * One set sits straight in zone 1. Several sets each get a labeled frame.
 */
export function layoutDoc(doc: CanvasDoc, reserveRows: Record<string, number> = {}): PlacedItem[] {
  const items: PlacedItem[] = []
  const pad = SIZE.zonePad
  const framed = doc.sets.length > 1
  const inner = framed ? SIZE.setPad : 0
  const contentW = SIZE.palette.w + SIZE.itemGap + SIZE.phone.w

  // Zone 1: design system.
  const z1x = 0
  const z1y = 0
  let y = z1y + SIZE.zoneLabel + pad
  let firstRowY = y
  doc.sets.forEach((set, i) => {
    const rows = Math.max(set.palette.swatches.length, reserveRows[set.id] ?? 0)
    const palH = paletteHeight(rows)
    const rowH = Math.max(palH, SIZE.phone.h)
    const top = y + (framed ? SIZE.setLabel + inner : 0)
    if (i === 0) firstRowY = top
    if (framed) {
      items.push({
        kind: 'setFrame',
        id: `frame:${set.id}`,
        zone: 'system',
        setId: set.id,
        x: z1x + pad,
        y,
        w: contentW + inner * 2,
        h: SIZE.setLabel + inner * 2 + rowH,
      })
    }
    items.push({ kind: 'palette', id: `palette:${set.id}`, zone: 'system', setId: set.id, x: z1x + pad + inner, y: top, w: SIZE.palette.w, h: palH })
    items.push({
      kind: 'welcome',
      id: `welcome:${set.id}`,
      zone: 'system',
      setId: set.id,
      x: z1x + pad + inner + SIZE.palette.w + SIZE.itemGap,
      y: top,
      w: SIZE.phone.w,
      h: SIZE.phone.h,
    })
    y = top + rowH + inner + SIZE.setGap
  })
  const z1w = pad * 2 + contentW + inner * 2
  const z1h = y - SIZE.setGap + pad - z1y

  // Zone 2: key screens, top aligned with the first row.
  const z2x = z1x + z1w + SIZE.zoneGap
  const z2y = z1y
  const journalY = firstRowY
  items.push({ kind: 'journal', id: 'journal', zone: 'screens', x: z2x + pad, y: journalY, w: SIZE.phone.w, h: SIZE.phone.h })
  const z2w = pad * 2 + SIZE.phone.w
  const z2h = journalY - z2y + SIZE.phone.h + pad

  return [
    { kind: 'zone', id: 'zone:system', zone: 'system', title: ZONE_TITLES.system, x: z1x, y: z1y, w: z1w, h: z1h },
    { kind: 'zone', id: 'zone:screens', zone: 'screens', title: ZONE_TITLES.screens, x: z2x, y: z2y, w: z2w, h: z2h },
    ...items,
  ]
}

export function unionRects(rects: Rect[]): Rect | null {
  if (rects.length === 0) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const r of rects) {
    minX = Math.min(minX, r.x)
    minY = Math.min(minY, r.y)
    maxX = Math.max(maxX, r.x + r.w)
    maxY = Math.max(maxY, r.y + r.h)
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}
