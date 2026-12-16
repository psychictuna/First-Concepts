import { useCallback } from 'react'
import { Tldraw, useEditor, useValue, type Editor, type TLEditorComponents } from 'tldraw'
import 'tldraw/tldraw.css'
import { layoutDoc, unionRects } from '../model/layout'
import { reserveRows, store } from '../model/store'
import type { CanvasDoc } from '../model/types'
import { cameraForRect, padRect, type Insets } from './camera'
import { attachCameraController } from './cameraController'
import { shapeUtils } from './shapes/shapes'
import { syncShapes } from './sync'

const licenseKey = import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined

/** Dots 24px apart on screen at any zoom. They pan with the camera, so the canvas still feels like it moves. */
const DOT_SPACING = 24

function DotGrid() {
  const editor = useEditor()
  const cam = useValue('camera', () => editor.getCamera(), [editor])
  return (
    <div
      className="dot-grid absolute inset-0"
      style={{
        backgroundSize: `${DOT_SPACING}px ${DOT_SPACING}px`,
        backgroundPosition: `${cam.x * cam.z}px ${cam.y * cam.z}px`,
      }}
    />
  )
}

const components: TLEditorComponents = { Background: DotGrid, Grid: null }

export function Canvas({ getInsets, onEditor }: { getInsets: () => Insets; onEditor?: (e: Editor) => void }) {
  const handleMount = useCallback(
    (editor: Editor) => {
      editor.updateInstanceState({ isReadonly: true })
      editor.setCurrentTool('hand')
      // People can look, not select: keep the selection empty.
      const offSelect = editor.sideEffects.registerBeforeChangeHandler('instance_page_state', (_prev, next) =>
        next.selectedShapeIds.length ? { ...next, selectedShapeIds: [] } : next,
      )

      let lastKey = ''
      let lastDoc: CanvasDoc | null = null
      const sync = () => {
        const s = store.get()
        const reserve = reserveRows(s)
        const key = JSON.stringify(reserve)
        if (s.doc === lastDoc && key === lastKey) return
        lastDoc = s.doc
        lastKey = key
        syncShapes(editor, layoutDoc(s.doc, reserve))
      }
      sync()
      const offStore = store.subscribe(sync)

      // Start slightly zoomed out with both zones in view. Start over comes back here.
      const overview = () => {
        const all = unionRects(layoutDoc(store.get().doc).filter((i) => i.kind === 'zone'))
        if (all) editor.setCamera(cameraForRect(editor, padRect(all, 80), getInsets(), 0.8), { immediate: true })
      }
      overview()
      const offCamera = attachCameraController(editor, getInsets, overview)

      // Exposed in development only, for browser checks of the camera.
      if (import.meta.env.DEV) (window as unknown as { __editor?: Editor }).__editor = editor
      onEditor?.(editor)
      return () => {
        offSelect()
        offStore()
        offCamera()
      }
    },
    [getInsets, onEditor],
  )

  return (
    <div className="absolute inset-0">
      <Tldraw
        hideUi
        autoFocus={false}
        licenseKey={licenseKey}
        shapeUtils={shapeUtils}
        components={components}
        onMount={handleMount}
      />
    </div>
  )
}
