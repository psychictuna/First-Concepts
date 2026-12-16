import { Button } from '@base-ui/react/button'
import { ChevronDown, LayoutGrid, MessageCircleQuestionMark, Redo2, Sun, Undo2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { redo, undo } from '../model/actions'
import { useAppState } from '../model/store'
import { IconButton } from './IconButton'

const floating = 'rounded-2xl border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_6px_20px_rgba(0,0,0,0.05)]'

/** Project name pill, top left. Static: there is only one project. */
export function ProjectPill({ className = '' }: { className?: string }) {
  return (
    <div className={`flex h-12 items-center gap-3 px-3 ${floating} ${className}`}>
      <LayoutGrid size={18} strokeWidth={1.75} aria-hidden="true" className="text-neutral-800" />
      <span className="h-5 w-px bg-black/10" aria-hidden="true" />
      <span className="truncate text-[15px] font-medium text-neutral-900">Dusk journal app</span>
      <ChevronDown size={14} aria-hidden="true" className="text-neutral-500" />
    </div>
  )
}

/** "New version" notice. Update and close both dismiss it: nothing to update in a demo. */
export function UpdateNotice({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(true)
  if (!open) return null
  return (
    <div className={`flex h-12 items-center gap-3 pr-2 pl-4 ${floating} ${className}`}>
      <span className="text-[15px] text-neutral-500">New version</span>
      <Button
        onClick={() => setOpen(false)}
        className="rounded-md px-1 text-[15px] font-medium text-neutral-900 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-ui"
      >
        Update
      </Button>
      <IconButton label="Dismiss" onClick={() => setOpen(false)}>
        <X size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
    </div>
  )
}

/** Bottom left: theme, undo and redo of decisions, feedback. */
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
    <div className={`flex h-11 items-center gap-1 px-1.5 ${floating} ${className}`}>
      <IconButton label="Theme">
        <Sun size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
      <span className="mx-1 h-5 w-px bg-black/10" aria-hidden="true" />
      <IconButton label="Undo decision" onClick={undo} disabled={!canUndo}>
        <Undo2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
      <IconButton label="Redo decision" onClick={redo} disabled={!canRedo}>
        <Redo2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
      <span className="mx-1 h-5 w-px bg-black/10" aria-hidden="true" />
      <IconButton label="Feedback">
        <MessageCircleQuestionMark size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
    </div>
  )
}
