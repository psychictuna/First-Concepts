import { useState, type PointerEvent } from 'react'
import { setInUse, restoreVersion } from '../../model/actions'
import { getInUseSet, getSet } from '../../model/doc'
import { useAppState, useDocFor } from '../../model/store'
import { paletteVars } from '../../model/tokens'
import { Focus } from './Focus'
import { JournalScreen } from '../../samples/JournalScreen'
import { PaletteCard } from '../../samples/PaletteCard'
import { WelcomeScreen } from '../../samples/WelcomeScreen'

// What each shape shows, read from the typed store.

/** Keeps clicks on controls inside a shape from reaching the canvas. */
const stop = (e: PointerEvent) => e.stopPropagation()

/** Frame icon: a square with small handles at its corners. */
export function FrameIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <rect x="3.5" y="3.5" width="9" height="9" stroke="currentColor" strokeWidth="1.3" />
      {[
        [1.5, 1.5],
        [10.5, 1.5],
        [1.5, 10.5],
        [10.5, 10.5],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="0.6" fill="var(--frame-handle, #fff)" stroke="currentColor" strokeWidth="1.3" />
      ))}
    </svg>
  )
}

export function ZoneBody({ title }: { title: string }) {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-9 shrink-0 items-start gap-2 text-[17px] font-semibold text-neutral-900">
        <FrameIcon className="mt-[3px]" />
        {title}
      </div>
      <div className="zone-frame flex-1 rounded-[14px]" />
    </div>
  )
}

export function PaletteBody({ setId }: { setId: string }) {
  const doc = useDocFor(`palette:${setId}`)
  const set = getSet(doc, setId)
  if (!set) return null
  return (
    <Focus itemId={`palette:${setId}`}>
      <PaletteCard palette={set.palette} headingExtra={<Versions setId={setId} />} />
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

export function ScreenBody({ screen, setId }: { screen: 'welcome' | 'journal'; setId: string }) {
  const journalDoc = useDocFor('journal')
  const welcomeDoc = useDocFor(`welcome:${setId}`)
  if (screen === 'journal') {
    // The journal always follows the set that is in use.
    const set = getInUseSet(journalDoc)
    return (
      <Focus itemId="journal">
        <JournalScreen
          vars={paletteVars(set.palette)}
          paletteName={set.palette.name}
          showNewestMarker={journalDoc.journal.showNewestMarker}
        />
      </Focus>
    )
  }
  const set = getSet(welcomeDoc, setId)
  if (!set) return null
  return (
    <Focus itemId={`welcome:${setId}`}>
      <WelcomeScreen vars={paletteVars(set.palette, { moonUsesAccent: set.moonUsesAccent })} paletteName={set.palette.name} />
    </Focus>
  )
}

export function SetFrameBody({ setId }: { setId: string }) {
  const set = useAppState((s) => getSet(s.doc, setId))
  const inUse = useAppState((s) => s.doc.inUseSetId === setId)
  const reviewing = useAppState((s) => !!s.review)
  if (!set) return null
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-8 shrink-0 items-start gap-3">
        <span className="flex items-center gap-2 text-[17px] font-semibold text-accent-ui">
          <FrameIcon />
          {set.palette.name}
        </span>
        {inUse ? (
          <span className="rounded-full bg-[#E6E0EF] px-2.5 py-0.5 text-[13px] font-medium text-accent-ui">In use</span>
        ) : (
          <button
            type="button"
            onPointerDown={stop}
            disabled={reviewing}
            onClick={() => setInUse(setId)}
            className="rounded-full bg-white px-2.5 py-0.5 text-[13px] font-medium text-neutral-700 ring-1 ring-black/10 outline-none hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-accent-ui disabled:text-neutral-400"
          >
            Set as in use
          </button>
        )}
      </div>
      <div className="flex-1 rounded-[14px] border border-[#E4E4E2] bg-[#F8F8F7]" />
    </div>
  )
}
