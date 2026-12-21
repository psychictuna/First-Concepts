import type { Rect } from '../model/types'

/** A page point p shows on screen at (p + camera) * z. */
export interface Camera {
  x: number
  y: number
  z: number
}

interface Point {
  x: number
  y: number
}

const MIN_ZOOM = 0.05
const MAX_ZOOM = 8
/** Double click zooms in to the next of these. */
const ZOOM_STEPS = [0.1, 0.25, 0.5, 1, 2, 4, 8]
const MAX_WHEEL_ZOOM = 10
/** How far the pointer travels before a press counts as a drag. */
const DRAG_START = { mouse: 4, touch: 6 }
/** Share of the glide speed lost every 60Hz frame after a drag is let go. */
const FRICTION = 0.09
const MAX_THROW = 1

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))
const easeOut = (t: number) => 1 - (1 - t) ** 5
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Safari reports trackpad pinches with its own event. */
type SafariGestureEvent = UIEvent & { scale: number; clientX: number; clientY: number }

export type Viewport = ReturnType<typeof createViewport>

/**
 * A surface to pan and zoom: drag, scroll, pinch, or double click.
 * It only holds the camera and reads gestures. Drawing is up to its subscribers.
 */
export function createViewport() {
  let camera: Camera = { x: 0, y: 0, z: 1 }
  let size = { w: 1, h: 1 }
  let stopMotion: (() => void) | null = null
  const listeners = new Set<() => void>()
  const userMoveListeners = new Set<() => void>()

  const apply = (next: Camera) => {
    camera = next
    listeners.forEach((l) => l())
  }

  const stop = () => {
    stopMotion?.()
    stopMotion = null
  }

  /** Calls step on every frame until it returns false or something else moves the camera. */
  const animate = (step: (elapsed: number) => boolean) => {
    stop()
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const elapsed = Math.max(0, now - last)
      last = now
      if (step(elapsed)) frame = requestAnimationFrame(tick)
      else stopMotion = null
    })
    stopMotion = () => cancelAnimationFrame(frame)
  }

  const setCamera = (next: Camera) => {
    stop()
    apply(next)
  }

  const glideTo = (to: Camera, duration: number, easing: (t: number) => number) => {
    const from = camera
    let t = 0
    animate((elapsed) => {
      t = Math.min(1, t + elapsed / duration)
      if (t === 1) {
        apply(to)
        return false
      }
      const e = easing(t)
      const mix = (a: number, b: number) => a + (b - a) * e
      // Mixing 1/z moves the visible page area in a straight line.
      apply({ x: mix(from.x, to.x), y: mix(from.y, to.y), z: 1 / mix(1 / from.z, 1 / to.z) })
      return true
    })
  }

  /** The camera at zoom z that shows the page point now under `from` at `to`. */
  const zoomed = (start: Camera, z: number, from: Point, to = from): Camera => {
    const next = clampZoom(z)
    return { x: start.x + to.x / next - from.x / start.z, y: start.y + to.y / next - from.y / start.z, z: next }
  }

  const notifyUserMove = () => userMoveListeners.forEach((l) => l())

  /** Moves the camera for the person, and tells whoever else was steering. */
  const userMove = (next: Camera) => {
    setCamera(next)
    notifyUserMove()
  }

  const attach = (el: HTMLElement) => {
    const off = new AbortController()
    const { signal } = off
    const pointers = new Map<number, Point>()
    let drag: { id: number; origin: Point; moving: boolean; threshold: number } | null = null
    let pinch: { center: Point; distance: number; start: Camera } | null = null
    let velocity = { x: 0, y: 0, at: 0 }
    let coasting = false

    const local = (e: { clientX: number; clientY: number }): Point => {
      const box = el.getBoundingClientRect()
      return { x: e.clientX - box.left, y: e.clientY - box.top }
    }

    const measure = () => {
      size = { w: el.clientWidth, h: el.clientHeight }
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(el)

    const fingers = () => {
      const [a, b] = [...pointers.values()] as [Point, Point]
      return {
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      }
    }

    const endDrag = () => {
      drag = null
      delete el.dataset.dragging
    }

    const coast = () => {
      const speed = Math.hypot(velocity.x, velocity.y)
      // Holding still before letting go means stay here.
      if (speed < 0.1 || performance.now() - velocity.at > 50 || reducedMotion()) return
      const limit = Math.min(1, MAX_THROW / speed)
      let vx = velocity.x * limit
      let vy = velocity.y * limit
      coasting = true
      animate((elapsed) => {
        apply({ ...camera, x: camera.x + (vx * elapsed) / camera.z, y: camera.y + (vy * elapsed) / camera.z })
        const keep = (1 - FRICTION) ** (elapsed / (1000 / 60))
        vx *= keep
        vy *= keep
        coasting = Math.hypot(vx, vy) > 0.01
        return coasting
      })
    }

    el.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'mouse' && e.button > 1) return
        // Keeps a middle click from starting the browser's own scrolling.
        if (e.button === 1) e.preventDefault()
        // A press catches a coasting canvas. It lets the app's own glides finish.
        if (coasting) stop()
        coasting = false
        el.setPointerCapture(e.pointerId)
        const point = local(e)
        pointers.set(e.pointerId, point)
        if (pointers.size === 1) {
          velocity = { x: 0, y: 0, at: e.timeStamp }
          const threshold = e.pointerType === 'mouse' ? DRAG_START.mouse : DRAG_START.touch
          drag = { id: e.pointerId, origin: point, moving: false, threshold }
        } else {
          endDrag()
          pinch = pointers.size === 2 ? { ...fingers(), start: camera } : null
        }
      },
      { signal },
    )

    el.addEventListener(
      'pointermove',
      (e) => {
        const prev = pointers.get(e.pointerId)
        if (!prev) return
        const point = local(e)
        pointers.set(e.pointerId, point)

        if (pinch) {
          const now = fingers()
          userMove(zoomed(pinch.start, (pinch.start.z * now.distance) / pinch.distance, pinch.center, now.center))
          return
        }
        if (!drag || drag.id !== e.pointerId) return

        const elapsed = e.timeStamp - velocity.at
        if (elapsed > 0) {
          const blend = 1 - 0.5 ** (elapsed / 16)
          velocity = {
            x: velocity.x + ((point.x - prev.x) / elapsed - velocity.x) * blend,
            y: velocity.y + ((point.y - prev.y) / elapsed - velocity.y) * blend,
            at: e.timeStamp,
          }
        }

        let from = prev
        if (!drag.moving) {
          from = drag.origin
          if (Math.hypot(point.x - from.x, point.y - from.y) < drag.threshold) return
          drag.moving = true
          el.dataset.dragging = ''
        }
        userMove({
          ...camera,
          x: camera.x + (point.x - from.x) / camera.z,
          y: camera.y + (point.y - from.y) / camera.z,
        })
      },
      { signal },
    )

    const onPointerEnd = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return
      pinch = null
      if (drag?.id !== e.pointerId) return
      const thrown = drag.moving && e.type === 'pointerup'
      endDrag()
      if (thrown) coast()
    }
    el.addEventListener('pointerup', onPointerEnd, { signal })
    el.addEventListener('pointercancel', onPointerEnd, { signal })
    el.addEventListener('lostpointercapture', onPointerEnd, { signal })

    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        // Chrome and Firefox report trackpad pinches as a wheel with Ctrl held.
        if (e.ctrlKey || e.metaKey) {
          const step = Math.min(MAX_WHEEL_ZOOM, Math.max(-MAX_WHEEL_ZOOM, e.deltaY)) / 100
          userMove(zoomed(camera, camera.z * (1 - step), local(e)))
          return
        }
        // Shift scrolls sideways. macOS already swaps the axes itself.
        const sideways = e.shiftKey && e.deltaX === 0
        const dx = sideways ? e.deltaY : e.deltaX
        const dy = sideways ? 0 : e.deltaY
        userMove({ ...camera, x: camera.x - dx / camera.z, y: camera.y - dy / camera.z })
      },
      { signal, passive: false },
    )

    let gestureZoom = 1
    const onGesture = (event: Event) => {
      event.preventDefault()
      // iPhones and iPads also send pointer events, which are handled above.
      if (pointers.size) return
      const e = event as SafariGestureEvent
      if (e.type === 'gesturestart') gestureZoom = camera.z
      else userMove(zoomed(camera, gestureZoom * e.scale, local(e)))
    }
    el.addEventListener('gesturestart', onGesture, { signal, passive: false })
    el.addEventListener('gesturechange', onGesture, { signal, passive: false })

    el.addEventListener(
      'dblclick',
      (e) => {
        const z = ZOOM_STEPS.find((step, i) => step - camera.z > (step - (ZOOM_STEPS[i - 1] ?? MIN_ZOOM)) / 2) ?? MAX_ZOOM
        const to = zoomed(camera, z, local(e))
        if (reducedMotion()) return userMove(to)
        glideTo(to, 220, easeOut)
        notifyUserMove()
      },
      { signal },
    )

    return () => {
      off.abort()
      resize.disconnect()
      stop()
    }
  }

  return {
    attach,
    getCamera: () => camera,
    getSize: () => size,
    /** Jumps to a camera and stops any movement. */
    setCamera,
    glideTo,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    /** Runs when the person pans or zooms, never when the app does. */
    onUserMove(l: () => void) {
      userMoveListeners.add(l)
      return () => {
        userMoveListeners.delete(l)
      }
    },
  }
}

export interface Insets {
  left: number
  top: number
  right: number
  bottom: number
}

/** Camera that fits a page rect inside the part of the viewport not covered by panels. */
export function cameraForRect(viewport: Viewport, rect: Rect, insets: Insets, maxZoom = 1): Camera {
  const size = viewport.getSize()
  const usable = {
    x: insets.left,
    y: insets.top,
    w: Math.max(1, size.w - insets.left - insets.right),
    h: Math.max(1, size.h - insets.top - insets.bottom),
  }
  const z = clampZoom(Math.min(maxZoom, usable.w / rect.w, usable.h / rect.h))
  return {
    x: (usable.x + (usable.w - rect.w * z) / 2) / z - rect.x,
    y: (usable.y + (usable.h - rect.h * z) / 2) / z - rect.y,
    z,
  }
}

export function padRect(r: Rect, pad: number): Rect {
  return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 }
}
