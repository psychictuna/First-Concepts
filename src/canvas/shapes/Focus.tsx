import type { ReactNode } from 'react'
import { useEditor, useValue } from 'tldraw'
import { useFocusState } from '../../model/store'

/**
 * During a preview, items the shown option changes get violet corner marks and
 * everything else fades slightly. Marks keep one size on screen at any zoom.
 */
export function Focus({ itemId, children }: { itemId: string; children: ReactNode }) {
  const state = useFocusState(itemId)
  const editor = useEditor()
  const z = useValue('zoom', () => editor.getZoomLevel(), [editor])
  const len = 14 / z
  const thick = 3 / z
  const off = 8 / z
  const corner = (pos: string) => ({
    position: 'absolute' as const,
    width: len,
    height: len,
    borderColor: 'var(--color-accent-ui)',
    borderStyle: 'solid',
    borderWidth: 0,
    borderRadius: thick,
    ...Object.fromEntries(
      pos.split(' ').flatMap((side) => [
        [side, -off],
        [`border${side[0]!.toUpperCase()}${side.slice(1)}Width`, thick],
      ]),
    ),
  })
  return (
    <div className="relative h-full w-full">
      <div className="focus-fade h-full w-full" style={{ opacity: state === 'faded' ? 0.4 : 1 }}>
        {children}
      </div>
      {state === 'marked' && (
        <div aria-hidden="true" className="focus-marks pointer-events-none">
          <span style={corner('top left')} />
          <span style={corner('top right')} />
          <span style={corner('bottom left')} />
          <span style={corner('bottom right')} />
        </div>
      )}
    </div>
  )
}
