import { Button } from '@base-ui/react/button'
import { Tooltip } from '@base-ui/react/tooltip'
import type { ReactNode } from 'react'

/**
 * A 28px icon button with a tooltip. Without onClick it is shown for the look of
 * the interface only: it stays focusable, says it is unavailable and does nothing.
 */
export function IconButton({
  label,
  onClick,
  disabled = false,
  pressed,
  small = false,
  muted = false,
  className = '',
  children,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  pressed?: boolean
  /** 20px hit area instead of 28px, for message actions. */
  small?: boolean
  /** Gray icon, as under messages in the reference. */
  muted?: boolean
  className?: string
  children: ReactNode
}) {
  const unavailable = !onClick
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Button
            onClick={unavailable || disabled ? undefined : onClick}
            aria-disabled={unavailable || disabled || undefined}
            aria-pressed={pressed}
            aria-label={unavailable ? `${label} (not part of this concept)` : label}
            className={`flex shrink-0 items-center justify-center outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-accent-ui aria-disabled:cursor-default aria-pressed:text-accent-ui ${
              small ? 'h-5 w-5 rounded-md' : 'h-7 w-7 rounded-lg'
            } ${disabled ? 'text-[#777] hover:bg-transparent' : muted ? 'text-[#7A7A7A]' : 'text-ink-ui'} ${className}`}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6}>
          <Tooltip.Popup className="rounded-md bg-neutral-900 px-2 py-1 text-[11.5px] text-white">
            {unavailable ? `${label}: not part of this concept` : label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
