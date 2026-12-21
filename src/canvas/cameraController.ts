import { detachCamera } from '../model/actions'
import { layoutDoc, unionRects } from '../model/layout'
import { reserveRows, store } from '../model/store'
import type { PlacedItem, Rect } from '../model/types'
import { cameraForRect, padRect, type Insets, type Viewport } from './viewport'

const GLIDE_MS = 500
const FRAME_PAD = 48
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Both zones, so the screens stay in view next to the colours they use. */
function everything(placed: PlacedItem[]): Rect | null {
  return unionRects(placed.filter((i) => i.kind === 'zone'))
}

const sameRect = (a: Rect | null, b: Rect | null) => !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h

/**
 * Moves the camera for previews. One glide when options arrive, to fit every zone,
 * and none while switching between them.
 * If the person pans or zooms, it stops following until they ask to go back.
 */
export function attachCameraController(viewport: Viewport, getInsets: () => Insets, overview: () => void) {
  let current: Rect | null = null
  let lastDetached = false
  let lastEpoch = store.get().cameraEpoch
  let lastIds = new Set<string>()

  const glide = (rect: Rect) => {
    const cam = cameraForRect(viewport, padRect(rect, FRAME_PAD), getInsets(), 1)
    if (reducedMotion()) viewport.setCamera(cam)
    else viewport.glideTo(cam, GLIDE_MS, easeInOut)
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
        const all = everything(placed)
        if (all) glide(all)
      }
      lastIds = ids
      return
    }
    lastIds = new Set(placed.map((i) => i.id))

    if (s.cameraDetached) {
      lastDetached = true
      return
    }
    const target = everything(placed)
    const reattached = lastDetached
    lastDetached = false
    if (!target) return
    if (!reattached && sameRect(target, current)) return
    current = target
    glide(target)
  }

  update()
  const off = store.subscribe(update)
  // Anything the person does to the camera during a preview detaches it.
  const offUser = viewport.onUserMove(detachCamera)
  return () => {
    off()
    offUser()
  }
}
