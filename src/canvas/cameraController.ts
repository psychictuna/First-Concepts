import type { Editor } from 'tldraw'
import { detachCamera } from '../model/actions'
import { itemsForChange } from '../model/changes'
import { layoutDoc, unionRects } from '../model/layout'
import { getProposal, reserveRows, store, type AppState } from '../model/store'
import type { PlacedItem, Rect, ZoneId } from '../model/types'
import { cameraForRect, padRect, type Insets } from './camera'

const GLIDE_MS = 500
const FRAME_PAD = 48
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Where the camera should look during a review, worked out from data only.
 * For each zone, the frame is every item that any option changes in that zone,
 * computed before moving. The shown option is framed by the zones it touches,
 * so options in the same zone share one frame and the camera stays still.
 */
function reviewTarget(s: AppState, placed: PlacedItem[]): Rect | null {
  if (!s.review) return null
  const p = getProposal(s, s.review.proposalId)
  if (!p) return null
  const byId = new Map(placed.map((i) => [i.id, i]))

  const zoneFrames = new Map<ZoneId, Rect[]>()
  for (const o of p.proposal.options) {
    for (const id of o.changes.flatMap(itemsForChange)) {
      const item = byId.get(id)
      if (item) zoneFrames.set(item.zone, [...(zoneFrames.get(item.zone) ?? []), item])
    }
  }
  const frameFor = (zones: Iterable<ZoneId>) => unionRects([...zones].flatMap((z) => zoneFrames.get(z) ?? []))

  const showing = p.proposal.options.find((o) => o.id === s.review!.showing)
  // The base stop changes nothing, so it keeps whatever frame is current.
  if (!showing) return null
  const zones = new Set(showing.changes.flatMap(itemsForChange).flatMap((id) => (byId.get(id) ? [byId.get(id)!.zone] : [])))
  return frameFor(zones)
}

const sameRect = (a: Rect | null, b: Rect | null) => !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h

/**
 * Moves the camera for previews. One glide when options arrive, none while
 * switching inside a zone, one glide when the shown option lives in another zone.
 * If the person pans or zooms, it stops following until they ask to go back.
 */
export function attachCameraController(editor: Editor, getInsets: () => Insets, overview: () => void) {
  let current: Rect | null = null
  let ownMoveUntil = 0
  let lastDetached = false
  let lastEpoch = store.get().cameraEpoch
  let lastIds = new Set<string>()

  const glide = (rect: Rect) => {
    const cam = cameraForRect(editor, padRect(rect, FRAME_PAD), getInsets(), 1)
    const instant = reducedMotion()
    ownMoveUntil = performance.now() + (instant ? 50 : GLIDE_MS + 80)
    editor.setCamera(cam, instant ? { immediate: true } : { animation: { duration: GLIDE_MS, easing: easeInOut } })
  }

  const update = () => {
    const s = store.get()
    if (s.cameraEpoch !== lastEpoch) {
      lastEpoch = s.cameraEpoch
      current = null
      overview()
    }
    const placed = layoutDoc(s.doc, reserveRows(s))

    if (!s.review) {
      current = null
      lastDetached = false
      // After a decision adds items, glide once so the new items are in view.
      const ids = new Set(placed.map((i) => i.id))
      const added = placed.filter((i) => !lastIds.has(i.id) && i.kind !== 'zone')
      if (lastIds.size && added.length) {
        const zone = placed.find((i) => i.kind === 'zone' && i.zone === added[0]!.zone)
        if (zone) glide(zone)
      }
      lastIds = ids
      return
    }
    lastIds = new Set(placed.map((i) => i.id))

    if (s.cameraDetached) {
      lastDetached = true
      return
    }
    const target = reviewTarget(s, placed)
    const reattached = lastDetached
    lastDetached = false
    if (!target) return
    if (!reattached && sameRect(target, current)) return
    current = target
    glide(target)
  }

  // Anything the person does to the camera during a preview detaches it.
  const onEvent = (info: { type: string; name?: string }) => {
    if (!store.get().review) return
    const isNav =
      info.type === 'wheel' ||
      info.type === 'pinch' ||
      (info.type === 'pointer' && info.name === 'pointer_move' && editor.inputs.getIsDragging())
    if (!isNav) return
    if (performance.now() < ownMoveUntil) editor.stopCameraAnimation()
    ownMoveUntil = 0
    detachCamera()
  }

  update()
  const off = store.subscribe(update)
  editor.on('event', onEvent)
  return () => {
    off()
    editor.off('event', onEvent)
  }
}
