import { useCallback } from 'react'
import { Canvas } from './canvas/Canvas'
import type { Insets } from './canvas/camera'
import { ORIGINAL_SET_ID } from './model/doc'
import { DEEP_BLUE, DEEP_GREEN, ORIGINAL } from './model/palettes'
import { store, useAppState } from './model/store'

// Step 1 only: a temporary switcher to check that recoloring works.
// Step 2 replaces it with the chat panel and the direction card.
const CHECKS = [ORIGINAL, DEEP_GREEN, DEEP_BLUE]

function RecolorCheck() {
  const active = useAppState((s) => (s.preview?.changes[0]?.kind === 'palette' ? s.preview.changes[0].palette.id : ORIGINAL.id))
  return (
    <div className="absolute top-10 left-4 z-10 flex items-center gap-1 rounded-2xl bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.06)]">
      <span className="px-2 text-[12px] text-neutral-500">Step 1 check</span>
      {CHECKS.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={active === p.id}
          onClick={() =>
            store.set({
              preview: p.id === ORIGINAL.id ? null : { changes: [{ kind: 'palette', setId: ORIGINAL_SET_ID, palette: p }] },
            })
          }
          className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-neutral-700 outline-none hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-accent-ui aria-pressed:bg-accent-ui aria-pressed:text-white"
        >
          {p.shortName}
        </button>
      ))}
    </div>
  )
}

export default function App() {
  const getInsets = useCallback((): Insets => {
    const wide = window.innerWidth >= 900
    return { left: wide ? 432 : 16, top: 16, right: 16, bottom: 16 }
  }, [])

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas getInsets={getInsets} />
      <RecolorCheck />
      <p className="pointer-events-none absolute top-3 right-4 z-10 text-[12px] text-neutral-600">
        Unofficial concept by Katherine Li. Sample project.
      </p>
    </div>
  )
}
