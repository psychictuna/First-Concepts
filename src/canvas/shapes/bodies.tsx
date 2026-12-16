import { useState, type PointerEvent, type ReactNode } from 'react'
import { setInUse, restoreVersion } from '../../model/actions'
import { getInUseSet, getSet } from '../../model/doc'
import { useAppState, useDocFor } from '../../model/store'
import { paletteVars } from '../../model/tokens'
import { SIZE } from '../../model/layout'
import { Focus, FocusMarks } from './Focus'
import { useZoom } from './useZoom'
import { JournalScreen } from '../../samples/JournalScreen'
import { PaletteCard } from '../../samples/PaletteCard'

// What each shape shows, read from the typed store.

/** Keeps clicks on controls inside a shape from reaching the canvas. */
const stop = (e: PointerEvent) => e.stopPropagation()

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
        headingExtra={<Versions setId={setId} />}
        wrapCard={(card) => <FocusMarks itemId={`palette:${setId}`}>{card}</FocusMarks>}
      />
    </Focus>
  )
}

/** "2 versions": shows earlier palettes on this card and restores one. */
function Versions({ setId }: { setId: string }) {
  const saved = useAppState((s) => getSet(s.doc, setId))
  const reviewing = useAppState((s) => !!s.review)
  const [open, setOpen] = useState(false)
  if (!saved || saved.history.length === 0) return null
  const count = saved.history.length + 1
  return (
    <div className="relative shrink-0" onPointerDown={stop}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-7 items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-medium text-neutral-700 ring-1 ring-black/10 outline-none hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-accent-ui"
      >
        {count} versions
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={open ? 'rotate-180' : ''}>
          <path d="M2 4l3 3 3-3" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-9 right-0 z-10 w-64 rounded-2xl bg-white p-2 text-[13px] shadow-[0_2px_4px_rgba(0,0,0,0.06),0_12px_32px_rgba(0,0,0,0.12)] ring-1 ring-black/5">
          <div className="flex items-center justify-between rounded-xl px-2 py-2">
            <span className="font-medium text-neutral-900">{saved.palette.name}</span>
            <span className="text-neutral-500">Current</span>
          </div>
          {saved.history.map((p, i) => (
            <div key={`${p.id}-${i}`} className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex h-3 w-10 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                  {p.swatches.map((s) => (
                    <span key={s.role} className="flex-1" style={{ backgroundColor: s.hex }} />
                  ))}
                </span>
                <span className="truncate text-neutral-800">{p.name}</span>
              </span>
              <button
                type="button"
                disabled={reviewing}
                onClick={() => {
                  setOpen(false)
                  restoreVersion(setId, i)
                }}
                className="shrink-0 rounded-full px-2.5 py-1 font-medium text-accent-ui outline-none hover:bg-[#EFEAF6] focus-visible:ring-2 focus-visible:ring-accent-ui disabled:text-neutral-400"
              >
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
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
  const inUse = useAppState((s) => s.doc.inUseSetId === setId)
  const reviewing = useAppState((s) => !!s.review)
  if (!set) return null
  return (
    <div className="relative h-full w-full">
      <CanvasLabel top={SIZE.setLabel}>
        <span className="flex items-center gap-2 text-accent-ui">
          <FrameIcon size={13} />
          {set.palette.name}
        </span>
        {inUse ? (
          <span className="ml-1 rounded-[4px] bg-[#E6E0EF] px-1.5 text-[11px] leading-4 font-medium text-accent-ui">In use</span>
        ) : (
          <button
            type="button"
            onPointerDown={stop}
            disabled={reviewing}
            onClick={() => setInUse(setId)}
            className="pointer-events-auto ml-1 rounded-[4px] bg-white px-1.5 text-[11px] leading-4 font-medium text-neutral-700 ring-1 ring-black/10 outline-none hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-accent-ui disabled:text-neutral-400"
          >
            Set as in use
          </button>
        )}
      </CanvasLabel>
      <div className="absolute inset-x-0 bottom-0 rounded-[14px] border border-[#E4E4E2] bg-[#F8F8F7]" style={{ top: SIZE.setLabel }} />
    </div>
  )
}
