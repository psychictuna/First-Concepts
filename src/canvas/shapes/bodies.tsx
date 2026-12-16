import { getInUseSet, getSet } from '../../model/doc'
import { useViewDoc } from '../../model/store'
import { paletteVars } from '../../model/tokens'
import { JournalScreen } from '../../samples/JournalScreen'
import { PaletteCard } from '../../samples/PaletteCard'
import { WelcomeScreen } from '../../samples/WelcomeScreen'

// What each shape shows, read from the typed store.
export function PaletteBody({ setId }: { setId: string }) {
  const doc = useViewDoc()
  const set = getSet(doc, setId)
  if (!set) return null
  return <PaletteCard palette={set.palette} />
}

export function ScreenBody({ screen, setId }: { screen: 'welcome' | 'journal'; setId: string }) {
  const doc = useViewDoc()
  if (screen === 'journal') {
    // The journal always follows the set that is in use.
    const set = getInUseSet(doc)
    return (
      <JournalScreen
        vars={paletteVars(set.palette)}
        paletteName={set.palette.name}
        showNewestMarker={doc.journal.showNewestMarker}
      />
    )
  }
  const set = getSet(doc, setId)
  if (!set) return null
  return <WelcomeScreen vars={paletteVars(set.palette, { moonUsesAccent: set.moonUsesAccent })} paletteName={set.palette.name} />
}

export function SetLabelBody({ setId }: { setId: string }) {
  const doc = useViewDoc()
  const set = getSet(doc, setId)
  if (!set) return null
  const inUse = doc.inUseSetId === setId
  return (
    <div className="flex h-full items-center gap-2 text-[14px] font-semibold text-neutral-800">
      {set.palette.shortName}
      {inUse && <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-medium text-neutral-700 ring-1 ring-black/10">In use</span>}
    </div>
  )
}

export function ZoneIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.5 1v12M10.5 1v12M1 3.5h12M1 10.5h12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}
