import { Button } from '@base-ui/react/button'
import { Tooltip } from '@base-ui/react/tooltip'
import { Lightbulb, ThumbsDown, Type } from 'lucide-react'
import type { ReactNode } from 'react'

// Measured from the reference at 2x and halved: content 42px from the panel edge,
// a 31 by 14px Beta tag, an 18px serif question, then 32px rows with 16px gray icons.

const icon = { size: 16, strokeWidth: 1.5, 'aria-hidden': true } as const

/** A page with a spark at its lower right, as in the reference. */
function BriefIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21.5H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2h8l5 5v5" />
      <path d="M14 2.5v5h5" />
      <path d="M18.5 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="currentColor" />
    </svg>
  )
}

/** Three overlapping circles, as in the reference moodboard icon. */
function MoodboardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="8" r="5" />
      <circle cx="8" cy="15.5" r="5" />
      <circle cx="16" cy="15.5" r="5" />
    </svg>
  )
}

const SUGGESTIONS: { label: string; icon: ReactNode }[] = [
  { label: 'Develop the idea', icon: <Lightbulb {...icon} /> },
  { label: 'Challenge the concept', icon: <ThumbsDown {...icon} /> },
  { label: 'Find creative opportunities in my brief', icon: <BriefIcon /> },
  { label: 'Develop an art direction and moodboard', icon: <MoodboardIcon /> },
  { label: 'Visualise my script', icon: <Type {...icon} /> },
]

/** The empty chat. The suggestions are there for the look; the scripted prompt waits in the chat box. */
export function NewChat() {
  return (
    <div className="flex h-full flex-col justify-center pl-[25px]">
      <span className="w-fit rounded-[4px] border border-[#E8E8E8] px-[5px] text-[11px] leading-[13px] text-[#7A7A7A]">Beta</span>
      <h2 className="font-display mt-[9px] text-[18px] leading-[22px] text-[#121212]">What do you want to achieve today?</h2>
      <ul className="mt-[24px] flex flex-col">
        {SUGGESTIONS.map((s) => (
          <li key={s.label}>
            <Tooltip.Root>
              <Tooltip.Trigger
                render={
                  <Button
                    aria-disabled="true"
                    aria-label={`${s.label} (not part of this concept)`}
                    className="-ml-1 flex h-8 items-center gap-[11px] rounded-lg pr-2 pl-1 text-[12px] text-[#7A7A7A] outline-none hover:text-[#5A5A5A] focus-visible:ring-2 focus-visible:ring-accent-ui aria-disabled:cursor-default"
                  />
                }
              >
                {s.icon}
                {s.label}
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner side="right" sideOffset={6}>
                  <Tooltip.Popup className="rounded-md bg-neutral-900 px-2 py-1 text-[11.5px] text-white">
                    Not part of this concept
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </li>
        ))}
      </ul>
    </div>
  )
}
