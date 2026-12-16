import { Tooltip } from '@base-ui/react/tooltip'
import { useCallback } from 'react'
import { Canvas } from './canvas/Canvas'
import type { Insets } from './canvas/camera'
import { useAppState } from './model/store'
import { ChatPanel } from './ui/ChatPanel'
import { HistoryBar, ProjectPill, UpdateNotice } from './ui/Chrome'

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
    return { left: wide ? PANEL_W + GAP * 2 : GAP, top: 48, right: GAP, bottom: 48 }
  }, [])

  return (
    <Tooltip.Provider delay={400}>
      <div className="relative h-full w-full overflow-hidden">
        <Canvas getInsets={getInsets} />
        <div className="absolute top-4 left-4 z-10 flex gap-3">
          <ProjectPill className="w-[260px]" />
          <UpdateNotice />
        </div>
        <ChatPanel className="absolute top-[76px] bottom-[72px] left-4 z-10 w-[400px]" />
        <HistoryBar className="absolute bottom-4 left-4 z-10" />
        <p className="pointer-events-none absolute top-3 right-4 z-10 text-[12px] text-neutral-600">
          Unofficial concept by Katherine Li. Sample project.
        </p>
        <LiveRegion />
      </div>
    </Tooltip.Provider>
  )
}
