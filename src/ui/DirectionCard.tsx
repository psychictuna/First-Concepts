import { Button } from '@base-ui/react/button'
import { Tooltip } from '@base-ui/react/tooltip'
import type { KeyboardEvent } from 'react'
import { applyShowing, availableStops, dismissReview, keepBase, keepBoth, reject, step, stopLabel, undo } from '../model/actions'
import { getProposal, useAppState } from '../model/store'

// Measured from toggle.png at 2x and halved: 12px padding, 14px medium text on
// 20px lines, 18px buttons with 12px semibold labels, 5px apart, 16px radius.
const btn =
  'h-[18px] rounded-[5px] px-3 text-[12px] leading-[18px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-1 focus-visible:ring-offset-[#E6E0EF]'
export const primaryBtn = `${btn} bg-accent-ui text-white hover:bg-[#3A0690]`
export const secondaryBtn = `${btn} bg-[#D6CAE8] text-accent-ui hover:bg-[#CBBCE2]`

/**
 * The card that takes the chat box's place during a preview. It keeps one
 * size at every stop, so the arrows and buttons never move under the cursor.
 */
export function DirectionCard() {
  const review = useAppState((s) => s.review)
  const p = useAppState((s) => (s.review ? getProposal(s, s.review.proposalId) : undefined))
  if (!review || !p) return null

  const stops = availableStops(p)
  const at = stops.indexOf(review.showing)
  const onBase = review.showing === 'base'
  const option = p.proposal.options.find((o) => o.id === review.showing)
  const openCount = stops.length - 1
  const text = option ? option.cardText : p.proposal.baseCardText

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

  return (
    <div className="flex flex-col gap-2">
      {review.note && (
        <p className="flex items-center gap-1.5 px-[13px] text-[12px] leading-[18px] text-[#7A7A7A]">
          <span className="truncate">{review.note.text}</span>
          <Button
            onClick={undo}
            className="shrink-0 rounded font-medium text-[#121212] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent-ui"
          >
            Undo
          </Button>
        </p>
      )}
      <section
        aria-label={`Preview: ${stopLabel(p, review.showing)}`}
        onKeyDown={onKeyDown}
        className="card-in rounded-2xl bg-[#E6E0EF] px-3 pt-[11px] pb-[13px] text-accent-ui"
      >
        <div className="flex items-start gap-2">
          <p className="min-h-10 min-w-0 flex-1 text-[14px] leading-5 font-medium">{text}</p>
          <span className="-mt-[3px] -mr-[5px] flex shrink-0">
            <ArrowButton dir={-1} disabled={at <= 0} label="Previous" />
            <ArrowButton dir={1} disabled={at >= stops.length - 1} label="Next" />
          </span>
        </div>
        <div className="mt-[22px] flex items-center gap-[5px]">
          {onBase ? (
            <Button className={primaryBtn} onClick={keepBase} aria-label={`Accept: keep the ${stopLabel(p, 'base').toLowerCase()} version`}>
              Accept
            </Button>
          ) : (
            <>
              <Button className={primaryBtn} onClick={applyShowing} aria-label={`Accept ${option?.name ?? ''}`}>
                Accept
              </Button>
              <Button className={secondaryBtn} onClick={reject} aria-label={`Cancel ${option?.name ?? ''}`}>
                Cancel
              </Button>
            </>
          )}
          <span className="flex-1" />
          {openCount >= 2 && (
            <Button className={secondaryBtn} onClick={keepBoth}>
              Keep both
            </Button>
          )}
        </div>
      </section>
    </div>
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
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-accent-ui outline-none hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-accent-ui disabled:text-accent-ui/30 disabled:hover:bg-transparent"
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
    <div className="card-in flex items-center justify-between gap-3 rounded-2xl bg-[#E6E0EF] py-2.5 pr-3 pl-3 text-[12px] leading-[18px] font-medium text-accent-ui">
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
