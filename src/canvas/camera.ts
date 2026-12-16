import type { Editor } from 'tldraw'
import type { Rect } from '../model/types'

export interface Insets {
  left: number
  top: number
  right: number
  bottom: number
}

/** Camera that fits a page rect inside the part of the viewport not covered by panels. */
export function cameraForRect(editor: Editor, rect: Rect, insets: Insets, maxZoom = 1) {
  const vp = editor.getViewportScreenBounds()
  const usable = {
    x: insets.left,
    y: insets.top,
    w: Math.max(1, vp.w - insets.left - insets.right),
    h: Math.max(1, vp.h - insets.top - insets.bottom),
  }
  const z = Math.min(maxZoom, usable.w / rect.w, usable.h / rect.h)
  return {
    x: (usable.x + (usable.w - rect.w * z) / 2) / z - rect.x,
    y: (usable.y + (usable.h - rect.h * z) / 2) / z - rect.y,
    z,
  }
}

export function padRect(r: Rect, pad: number): Rect {
  return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 }
}
