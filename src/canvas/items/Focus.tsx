import type { ReactNode } from 'react'
import { useFocusState } from '../../model/store'
import { useZoom } from './useZoom'

// Corner marks measured from the recording: a quarter arc 6px across,
// 1.75px violet with a white halo, its corner 7.5px outside the item.
// Coordinates are screen pixels with the item's corner at 0,0.
const ARCS = [
  { x: '0%', y: '0%', d: 'M-7.5 -1.5A6 6 0 0 1 -1.5 -7.5' },
  { x: '100%', y: '0%', d: 'M1.5 -7.5A6 6 0 0 1 7.5 -1.5' },
  { x: '100%', y: '100%', d: 'M7.5 1.5A6 6 0 0 1 1.5 7.5' },
  { x: '0%', y: '100%', d: 'M-1.5 7.5A6 6 0 0 1 -7.5 1.5' },
] as const

/**
 * During a preview, items the shown option changes get violet corner marks and
 * everything else fades slightly. Pass marks={false} to place the marks inside
 * with FocusMarks instead, around one part of the item.
 */
export function Focus({ itemId, marks = true, children }: { itemId: string; marks?: boolean; children: ReactNode }) {
  const state = useFocusState(itemId)
  const body = (
    <div className="focus-fade h-full w-full" style={{ opacity: state === 'faded' ? 0.4 : 1 }}>
      {children}
    </div>
  )
  return marks ? (
    <FocusMarks itemId={itemId} className="h-full w-full">
      {body}
    </FocusMarks>
  ) : (
    body
  )
}

/** Corner marks around its children while the item is marked. They keep one size on screen at any zoom. */
export function FocusMarks({ itemId, className = '', children }: { itemId: string; className?: string; children: ReactNode }) {
  const state = useFocusState(itemId)
  const z = useZoom()
  return (
    <div className={`relative ${className}`}>
      {children}
      {state === 'marked' && (
        <div aria-hidden="true" className="focus-marks pointer-events-none">
          {ARCS.map((a) => (
            <div
              key={a.d}
              style={{
                position: 'absolute',
                left: a.x,
                top: a.y,
                width: 0,
                height: 0,
                transform: `scale(${1 / z})`,
                transformOrigin: '0 0',
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="-12 -12 24 24"
                fill="none"
                style={{
                  position: 'absolute',
                  left: -12,
                  top: -12,
                  overflow: 'visible',
                }}
              >
                <path d={a.d} stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
                <path d={a.d} stroke="var(--color-accent-ui)" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
