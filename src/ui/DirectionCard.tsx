import { Button } from '@base-ui/react/button'
import { Tooltip } from '@base-ui/react/tooltip'
import type { KeyboardEvent, ReactNode } from 'react'
import {
  applyShowing,
  availableStops,
  baseLabel,
  dismissReview,
  keepBase,
  keepBoth,
  reject,
  show,
  step,
  stopLabel,
  undo,
} from '../model/actions'
import { getInUseSet } from '../model/doc'
import { getProposal, useAppState } from '../model/store'
import type { Palette } from '../model/types'

const primaryBtn =
  'h-5 rounded-md bg-accent-ui px-3 text-[11.5px] font-semibold text-white outline-none hover:bg-[#3A0690] focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-1 focus-visible:ring-offset-[#E6E0EF]'
const secondaryBtn =
  'h-5 rounded-md bg-[#D6CAE8] px-3 text-[11.5px] font-semibold text-accent-ui outline-none hover:bg-[#CBBCE2] focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-1 focus-visible:ring-offset-[#E6E0EF]'

/**
 * The card above the chat box. It keeps one size at every stop,
 * so the arrows never move under the cursor.
 */
export function DirectionCard() {
  const review = useAppState((s) => s.review)
  const p = useAppState((s) => (s.review ? getProposal(s, s.review.proposalId) : undefined))
  const savedPalette = useAppState((s) => getInUseSet(s.doc).palette)
  if (!review || !p) return null

  const stops = availableStops(p)
  const at = stops.indexOf(review.showing)
  const onBase = review.showing === 'base'
  const option = p.proposal.options.find((o) => o.id === review.showing)
  const openCount = stops.length - 1
  const name = stopLabel(p, review.showing)
  // For palette options the strip shows the option's palette; otherwise what is on the canvas.
  const strip: Palette = option && option.changes.some((c) => c.kind === 'palette') ? option.palette : savedPalette

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      e.stopPropagation()
      step(e.key === 'ArrowLeft' ? -1 : 1)
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      dismissReview()
    }
  }

  // Every stop of the proposal is listed, so the stop row never changes length.
  const allStops = ['base', ...p.proposal.options.map((o) => o.id)]

  return (
    <section
      aria-label="Direction preview"
      onKeyDown={onKeyDown}
      className="card-in rounded-2xl bg-[#E6E0EF] px-2 pt-2 pb-3 text-accent-ui"
    >
      <div className="flex items-center gap-2">
        <ArrowButton dir={-1} disabled={at <= 0} label="Previous" />
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[14px] leading-5 font-medium" aria-live="off">
            {name}
          </p>
          <div className="mt-0.5 flex items-center justify-center gap-0.5" role="group" aria-label="Stops">
            {allStops.map((id, i) => {
              const available = stops.includes(id)
              const active = id === review.showing
              const label = id === 'base' ? baseLabel(p) : String(i)
              return (
                <Button
                  key={id}
                  onClick={() => show(id)}
                  disabled={!available}
                  focusableWhenDisabled
                  aria-pressed={active}
                  aria-label={id === 'base' ? label : `${i}: ${stopLabel(p, id)}${available ? '' : ', rejected'}`}
                  className={`h-[18px] min-w-[18px] rounded-full px-1.5 text-[11px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent-ui ${
                    active
                      ? 'bg-accent-ui text-white'
                      : available
                        ? 'text-accent-ui hover:bg-[#D6CAE8]'
                        : 'text-accent-ui/40 line-through'
                  }`}
                >
                  {label}
                </Button>
              )
            })}
          </div>
        </div>
        <ArrowButton dir={1} disabled={at >= stops.length - 1} label="Next" />
      </div>

      <div className="mx-[5px] mt-2.5 flex h-1.5 overflow-hidden rounded-full" aria-hidden="true">
        {strip.swatches.map((s) => (
          <span key={s.role} className="strip-seg flex-1" style={{ backgroundColor: s.hex }} />
        ))}
      </div>

      <div className="mx-[5px] mt-3 flex gap-[5px]">
        {onBase ? (
          <>
            <Button className={primaryBtn} onClick={keepBase}>
              Keep {baseLabel(p).toLowerCase()}
            </Button>
            {openCount >= 2 && (
              <Button className={secondaryBtn} onClick={keepBoth}>
                Keep both
              </Button>
            )}
          </>
        ) : (
          <>
            <Button className={primaryBtn} onClick={applyShowing}>
              Use this
            </Button>
            {openCount >= 2 && (
              <Button className={secondaryBtn} onClick={keepBoth}>
                Keep both
              </Button>
            )}
            <Button className={secondaryBtn} onClick={reject} aria-label={`Reject ${option?.name ?? ''}`}>
              Reject
            </Button>
          </>
        )}
      </div>

      <div className="mx-[5px] mt-2.5 flex h-4 items-center justify-between gap-2 text-[11.5px] text-accent-ui/80">
        {review.note ? (
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{review.note.text}</span>
            <TextButton onClick={undo}>Undo</TextButton>
          </span>
        ) : (
          <span className="truncate">Preview only. Nothing is saved yet.</span>
        )}
        <span className="flex shrink-0 items-center gap-2">
          <kbd className="hidden font-sans text-accent-ui/60 sm:inline" aria-hidden="true">
            ← → to switch
          </kbd>
          <TextButton onClick={dismissReview}>Close</TextButton>
        </span>
      </div>
    </section>
  )
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button
      onClick={onClick}
      className="rounded px-1 font-semibold text-accent-ui underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-ui"
    >
      {children}
    </Button>
  )
}

function ArrowButton({ dir, disabled, label }: { dir: -1 | 1; disabled: boolean; label: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Button
            onClick={() => step(dir)}
            disabled={disabled}
            focusableWhenDisabled
            aria-label={`${label} direction`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-accent-ui outline-none hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-accent-ui disabled:text-accent-ui/30 disabled:hover:bg-transparent"
          />
        }
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={dir === 1 ? 'rotate-180' : ''}>
          <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6}>
          <Tooltip.Popup className="rounded-md bg-neutral-900 px-2 py-1 text-[11.5px] text-white">
            {label} ({dir === -1 ? '←' : '→'})
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

export function OutcomeBar({ finished, onStartOver }: { finished: boolean; onStartOver: () => void }) {
  const outcome = useAppState((s) => s.outcome)
  if (!outcome && !finished) return null
  return (
    <div className="card-in flex items-center justify-between gap-3 rounded-2xl bg-[#E6E0EF] py-2.5 pr-2.5 pl-[13px] text-[12px] leading-[18px] font-medium text-accent-ui">
      <span className="min-w-0">{outcome?.text ?? 'All done.'}</span>
      <span className="flex shrink-0 items-center gap-[5px]">
        {outcome && (
          <Button className={secondaryBtn} onClick={undo}>
            Undo
          </Button>
        )}
        {finished && (
          <Button className={primaryBtn} onClick={onStartOver}>
            Start over
          </Button>
        )}
      </span>
    </div>
  )
}
