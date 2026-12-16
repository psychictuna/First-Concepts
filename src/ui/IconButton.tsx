import { Button } from '@base-ui/react/button'
import { Tooltip } from '@base-ui/react/tooltip'
import type { ReactNode } from 'react'

/**
 * An icon button with a tooltip. Without onClick it is shown for the look of the
 * interface only: it stays focusable, says it is unavailable and does nothing.
 */
export function IconButton({
  label,
  onClick,
  disabled = false,
  pressed,
  className = '',
  children,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  pressed?: boolean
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
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-800 outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-accent-ui aria-disabled:cursor-default ${
              disabled ? 'text-neutral-400 hover:bg-transparent' : ''
            } ${className}`}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6}>
          <Tooltip.Popup className="rounded-md bg-neutral-900 px-2 py-1 text-[12px] text-white">
            {unavailable ? `${label}: not part of this concept` : label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
