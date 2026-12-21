import type { ReactNode } from 'react'
import { getInUseSet, getSet } from '../../model/doc'
import { useAppState, useDocFor } from '../../model/store'
import { paletteVars } from '../../model/tokens'
import { SIZE } from '../../model/layout'
import { Focus, FocusMarks } from './Focus'
import { useZoom } from './useZoom'
import { JournalScreen } from '../../samples/JournalScreen'
import { PaletteCard } from '../../samples/PaletteCard'

// What each canvas item shows, read from the typed store.

/** Frame icon: a square with small handles at its corners. */
export function FrameIcon({ className, size = 16 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <rect x="3.5" y="3.5" width="9" height="9" stroke="currentColor" strokeWidth="1.4" />
      {[
        [1.5, 1.5],
        [10.5, 1.5],
        [1.5, 10.5],
        [10.5, 10.5],
      ].map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="4"
          height="4"
          rx="0.6"
          fill="var(--frame-handle, #fff)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      ))}
    </svg>
  )
}

/**
 * A group or frame name, as in the reference: a 13px frame icon and 12px medium text
 * that keep one size on screen. Far out it shrinks a little, so it never runs into
 * the frame above.
 */
function CanvasLabel({ top, children }: { top: number; children: ReactNode }) {
  const z = useZoom()
  const scale = Math.min(1 / z, 2.5)
  return (
    <div className="absolute left-0" style={{ top: 0, height: top, width: '100%' }}>
      <div
        className="absolute bottom-0 left-0 flex items-center gap-2 pb-[10px] text-[12px] leading-4 font-medium whitespace-nowrap"
        style={{ transform: `scale(${scale})`, transformOrigin: '0 100%' }}
      >
        {children}
      </div>
    </div>
  )
}

export function ZoneBody({ title }: { title: string }) {
  return (
    <div className="relative h-full w-full">
      <CanvasLabel top={SIZE.zoneLabel}>
        <span className="flex items-center gap-2 text-[#1A1A1A]">
          <FrameIcon size={13} />
          {title}
        </span>
      </CanvasLabel>
      <div className="zone-frame absolute inset-x-0 bottom-0 rounded-[14px]" style={{ top: SIZE.zoneLabel }} />
    </div>
  )
}

export function PaletteBody({ setId }: { setId: string }) {
  const doc = useDocFor(`palette:${setId}`)
  const set = getSet(doc, setId)
  if (!set) return null
  return (
    <Focus itemId={`palette:${setId}`} marks={false}>
      <PaletteCard
        palette={set.palette}
        wrapCard={(card) => <FocusMarks itemId={`palette:${setId}`}>{card}</FocusMarks>}
      />
    </Focus>
  )
}

/** The Journal always follows the set that is in use. Previews never touch it. */
export function ScreenBody() {
  const doc = useDocFor('journal')
  const set = getInUseSet(doc)
  return (
    <Focus itemId="journal">
      <JournalScreen vars={paletteVars(set.palette)} paletteName={set.palette.name} />
    </Focus>
  )
}

export function SetFrameBody({ setId }: { setId: string }) {
  const set = useAppState((s) => getSet(s.doc, setId))
  if (!set) return null
  return (
    <div className="relative h-full w-full">
      <CanvasLabel top={SIZE.setLabel}>
        <span className="flex items-center gap-2 text-accent-ui">
          <FrameIcon size={13} />
          {set.palette.name}
        </span>
      </CanvasLabel>
      <div className="absolute inset-x-0 bottom-0 rounded-[14px] border border-[#E4E4E2] bg-[#F8F8F7]" style={{ top: SIZE.setLabel }} />
    </div>
  )
}
