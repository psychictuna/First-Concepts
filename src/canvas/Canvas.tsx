import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { layoutDoc, unionRects } from '../model/layout'
import { reserveRows, store, useAppState } from '../model/store'
import type { PlacedItem } from '../model/types'
import { attachCameraController } from './cameraController'
import { PaletteBody, ScreenBody, SetFrameBody, ZoneBody } from './items/bodies'
import { ViewportContext } from './items/useZoom'
import { cameraForRect, createViewport, padRect, type Insets } from './viewport'

/** Dots 24px apart on screen at any zoom. They pan with the camera, so the canvas still feels like it moves. */
const DOT_SPACING = 24

function ItemBody({ item }: { item: PlacedItem }) {
  switch (item.kind) {
    case 'zone':
      return <ZoneBody title={item.title} />
    case 'palette':
      return <PaletteBody setId={item.setId} />
    case 'journal':
      return <ScreenBody />
    case 'setFrame':
      return <SetFrameBody setId={item.setId} />
  }
}

/** Everything on the canvas, at its page position. Layout order is stacking order, so frames sit under what they hold. */
const Items = memo(function Items() {
  const doc = useAppState((s) => s.doc)
  // Compared as text, because reserveRows returns a new object each time.
  const reserve = useAppState((s) => JSON.stringify(reserveRows(s)))
  const items = useMemo(() => layoutDoc(doc, JSON.parse(reserve)), [doc, reserve])
  return items.map((item) => (
    <div
      key={item.id}
      className="absolute top-0 left-0"
      style={{ width: item.w, height: item.h, transform: `translate(${item.x}px, ${item.y}px)` }}
    >
      <ItemBody item={item} />
    </div>
  ))
})

export function Canvas({ getInsets }: { getInsets: () => Insets }) {
  const [viewport] = useState(createViewport)
  const surface = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const detach = viewport.attach(surface.current!)

    // Written straight to the page, so panning never re-renders the items.
    const offDraw = viewport.subscribe(() => {
      const { x, y, z } = viewport.getCamera()
      surface.current!.style.backgroundPosition = `${x * z}px ${y * z}px`
      layer.current!.style.transform = `scale(${z}) translate(${x}px, ${y}px)`
    })

    // Start slightly zoomed out with both zones in view. Start over comes back here.
    const overview = () => {
      const all = unionRects(layoutDoc(store.get().doc).filter((i) => i.kind === 'zone'))
      if (all) viewport.setCamera(cameraForRect(viewport, padRect(all, 80), getInsets(), 0.8))
    }
    overview()
    const offCamera = attachCameraController(viewport, getInsets, overview)

    return () => {
      offCamera()
      offDraw()
      detach()
    }
  }, [viewport, getInsets])

  return (
    <ViewportContext value={viewport}>
      <div
        ref={surface}
        className="canvas dot-grid absolute inset-0"
        style={{ backgroundSize: `${DOT_SPACING}px ${DOT_SPACING}px` }}
      >
        <div ref={layer} className="pointer-events-none absolute top-0 left-0 h-px w-px origin-top-left">
          <Items />
        </div>
      </div>
    </ViewportContext>
  )
}
