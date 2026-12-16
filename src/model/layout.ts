import type { CanvasDoc, PlacedItem, Rect, ZoneId } from './types'

export const SIZE = {
  palette: { w: 320, h: 404 },
  phone: { w: 300, h: 620 },
  setLabel: { h: 32 },
  zonePad: 40,
  zoneTitle: 44,
  itemGap: 48,
  setGap: 64,
  zoneGap: 360,
} as const

export const ZONE_TITLES: Record<ZoneId, string> = {
  system: 'Design system',
  screens: 'Key screens',
}

/**
 * Pure layout: the same doc always gives the same rects.
 * Zone 1 stacks one row per design set. Zone 2 sits to the right.
 */
export function layoutDoc(doc: CanvasDoc): PlacedItem[] {
  const items: PlacedItem[] = []
  const pad = SIZE.zonePad
  const showLabels = doc.sets.length > 1
  const rowH = Math.max(SIZE.palette.h, SIZE.phone.h)

  // Zone 1: design system.
  const z1x = 0
  const z1y = 0
  let y = z1y + SIZE.zoneTitle + pad / 2
  for (const set of doc.sets) {
    if (showLabels) {
      items.push({
        kind: 'setLabel',
        id: `label:${set.id}`,
        zone: 'system',
        setId: set.id,
        x: z1x + pad,
        y,
        w: SIZE.palette.w + SIZE.itemGap + SIZE.phone.w,
        h: SIZE.setLabel.h,
      })
      y += SIZE.setLabel.h + 12
    }
    items.push({
      kind: 'palette',
      id: `palette:${set.id}`,
      zone: 'system',
      setId: set.id,
      x: z1x + pad,
      y,
      ...SIZE.palette,
    })
    items.push({
      kind: 'welcome',
      id: `welcome:${set.id}`,
      zone: 'system',
      setId: set.id,
      x: z1x + pad + SIZE.palette.w + SIZE.itemGap,
      y,
      ...SIZE.phone,
    })
    y += rowH + SIZE.setGap
  }
  const z1w = pad * 2 + SIZE.palette.w + SIZE.itemGap + SIZE.phone.w
  const z1h = y - SIZE.setGap + pad - z1y

  // Zone 2: key screens.
  const z2x = z1x + z1w + SIZE.zoneGap
  const z2y = z1y
  items.push({
    kind: 'journal',
    id: 'journal',
    zone: 'screens',
    x: z2x + pad,
    y: z2y + SIZE.zoneTitle + pad / 2,
    ...SIZE.phone,
  })
  const z2w = pad * 2 + SIZE.phone.w
  const z2h = SIZE.zoneTitle + pad / 2 + SIZE.phone.h + pad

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
