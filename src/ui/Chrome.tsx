import { Button } from '@base-ui/react/button'
import { ChevronDown, LayoutGrid, LocateFixed, Redo2, Sun, Undo2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { backToPreview, redo, undo } from '../model/actions'
import { useAppState } from '../model/store'
import { ICON } from './icon'
import { IconButton } from './IconButton'

// Sizes are measured from the reference at 2x and halved.
// Floating bars: 36px tall, 16px radius, light fill with a white edge.
const bar = 'h-9 rounded-2xl border border-white bg-[#F7F7F7] shadow-[0_1px_2px_rgba(0,0,0,0.05),0_4px_12px_rgba(0,0,0,0.05)]'
const divider = (h: string) => <span className={`mx-1 ${h} w-px shrink-0 bg-[#E4E4E4]`} aria-hidden="true" />

/** A small square-bubble-with-question icon, drawn in Lucide's style. */
function FeedbackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h7" />
      <path d="M15.5 6.5a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.8.6-.8 1.1v.5" />
      <path d="M18 13.5h.01" />
    </svg>
  )
}

/** Project name pill, 220 by 36. Static: there is only one project. */
export function ProjectPill({ className = '' }: { className?: string }) {
  return (
    <div className={`flex w-[220px] items-center px-[2px] ${bar} ${className}`}>
      <span className="flex h-7 w-7 items-center justify-center text-ink-ui">
        <LayoutGrid {...ICON} size={15} />
      </span>
      {divider('h-4')}
      <span className="flex min-w-0 items-center gap-2.5 pr-2 pl-[6px]">
        <span className="truncate text-[11.5px] font-medium text-ink-ui">Dusk journal app</span>
        <ChevronDown size={10} strokeWidth={2.4} aria-hidden="true" className="shrink-0 text-[#6F6F6F]" />
      </span>
    </div>
  )
}

/** "New version" notice. Update and close both dismiss it: nothing to update in a demo. */
export function UpdateNotice({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(true)
  if (!open) return null
  return (
    <div className={`flex items-center pr-1 pl-3 ${bar} bg-white ${className}`}>
      <span className="text-[11.5px] font-medium text-[#7A7A7A]">New version</span>
      <Button
        onClick={() => setOpen(false)}
        className="ml-2 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-ink-ui outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-accent-ui"
      >
        Update
      </Button>
      <IconButton label="Dismiss" onClick={() => setOpen(false)} className="ml-2">
        <X {...ICON} />
      </IconButton>
    </div>
  )
}

/** Bottom left, 136 by 36: theme, undo and redo of decisions, feedback. */
export function HistoryBar({ className = '' }: { className?: string }) {
  const canUndo = useAppState((s) => s.past.length > 0)
  const canRedo = useAppState((s) => s.future.length > 0)

  // Cmd or Ctrl + Z to undo, with Shift to redo. Ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || (t.tagName === 'TEXTAREA' && !(t as HTMLTextAreaElement).readOnly))) return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`flex w-fit items-center px-[2px] ${bar} ${className}`}>
      <IconButton label="Theme">
        <Sun {...ICON} />
      </IconButton>
      {divider('h-3')}
      <IconButton label="Undo decision" onClick={undo} disabled={!canUndo}>
        <Undo2 {...ICON} size={15} />
      </IconButton>
      <IconButton label="Redo decision" onClick={redo} disabled={!canRedo}>
        <Redo2 {...ICON} size={15} />
      </IconButton>
      {divider('h-3')}
      <IconButton label="Feedback">
        <FeedbackIcon />
      </IconButton>
    </div>
  )
}

/** Shown after the person pans or zooms during a preview. */
export function BackToPreview({ className = '' }: { className?: string }) {
  const show = useAppState((s) => !!s.review && s.cameraDetached)
  if (!show) return null
  return (
    <Button
      onClick={backToPreview}
      className={`card-in flex items-center gap-2 pr-3.5 pl-3 text-[11.5px] font-medium text-accent-ui outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-accent-ui ${bar} bg-white ${className}`}
    >
      <LocateFixed {...ICON} />
      Back to preview
    </Button>
  )
}
