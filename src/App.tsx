import { Tooltip } from '@base-ui/react/tooltip'
import { useCallback } from 'react'
import { Canvas } from './canvas/Canvas'
import type { Insets } from './canvas/viewport'
import { useAppState } from './model/store'
import { ChatPanel } from './ui/ChatPanel'
import { BackToPreview, HistoryBar, ProjectPill, UpdateNotice } from './ui/Chrome'

const PANEL_W = 400
const GAP = 16

function LiveRegion() {
  const announcement = useAppState((s) => s.announcement)
  return (
    <p className="sr-only" aria-live="polite" role="status">
      {announcement}
    </p>
  )
}

export default function App() {
  const getInsets = useCallback((): Insets => {
    const wide = window.innerWidth >= 900
    return { left: wide ? 22 + PANEL_W + GAP : GAP, top: 54, right: GAP, bottom: 48 }
  }, [])

  return (
    <Tooltip.Provider delay={400}>
      <div className="relative h-full w-full overflow-hidden">
        <Canvas getInsets={getInsets} />
        {/* Positions measured from the reference: 22px from the left, pill at 10px,
            panel 8px below it, toolbar 8px below the panel and 28px from the bottom. */}
        <div className="absolute top-[10px] left-[22px] z-10 flex gap-[10px]">
          <ProjectPill />
          <UpdateNotice />
        </div>
        <ChatPanel className="absolute top-[54px] bottom-[72px] left-[22px] z-10 w-[400px]" />
        <HistoryBar className="absolute bottom-[28px] left-[22px] z-10" />
        <div className="pointer-events-none absolute right-0 bottom-[28px] left-[438px] z-10 flex justify-center">
          <BackToPreview className="pointer-events-auto" />
        </div>
        <p className="pointer-events-none absolute top-[10px] right-[22px] z-10 rounded-full bg-[#F7F7F7]/90 px-3 py-1 text-[12px] text-neutral-600 shadow-[0_0_0_1px_rgba(0,0,0,0.04)] backdrop-blur-sm">
          Unofficial concept by Katherine Li. Sample project.
        </p>
        <LiveRegion />
      </div>
    </Tooltip.Provider>
  )
}
