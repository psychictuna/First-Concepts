import type { CSSProperties } from 'react'
import { PhoneFrame } from './PhoneFrame'

const ENTRIES = [
  { time: '9:48 pm', text: 'Walked home the long way. The river was all orange light.', pop: 'var(--pop-1)' },
  { time: '7:15 pm', text: 'Called my sister. Felt lighter after.', pop: 'var(--pop-2)' },
  { time: '6:02 pm', text: 'Finished the hard email. Made tea instead of a second one.', pop: 'var(--pop-3)' },
]

export function JournalScreen({
  vars,
  paletteName,
  showNewestMarker,
}: {
  vars: CSSProperties
  paletteName: string
  showNewestMarker: boolean
}) {
  return (
    <PhoneFrame style={vars} label={`Journal screen in the ${paletteName} palette`}>
      <div className="flex flex-1 flex-col px-5 pt-6">
        <p className="text-[13px] font-medium" style={{ color: 'var(--i)' }}>
          3 entries
        </p>
        <h3 className="font-display mt-1 text-[30px] leading-[1.1]" style={{ color: 'var(--i)' }}>
          Tuesday evening
        </h3>
        <ul className="mt-6 flex flex-col gap-3">
          {ENTRIES.map((e, i) => (
            <li
              key={e.time}
              className="relative flex gap-3 rounded-2xl p-4"
              style={{ backgroundColor: 'color-mix(in srgb, var(--s) 28%, var(--c))' }}
            >
              <span className="mt-0.5 block w-1 shrink-0 self-stretch rounded-full" style={{ backgroundColor: e.pop }} />
              <span className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold" style={{ color: 'var(--i)' }}>
                  {e.time}
                </span>
                <span className="text-[14px] leading-snug" style={{ color: 'var(--i)' }}>
                  {e.text}
                </span>
              </span>
              {i === 0 && (
                // Space is always reserved, so the marker never shifts the layout.
                <span
                  aria-hidden={!showNewestMarker}
                  className="marker absolute top-3 right-3 block h-3 w-3 rounded-full"
                  style={{ backgroundColor: 'var(--a)', opacity: showNewestMarker ? 1 : 0 }}
                />
              )}
            </li>
          ))}
        </ul>
        {showNewestMarker && <span className="sr-only">The newest entry is marked.</span>}
      </div>
      <nav className="mx-4 mb-4 flex items-center justify-around rounded-full px-2 py-2" style={{ backgroundColor: 'var(--i)' }}>
        <span className="flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold" style={{ backgroundColor: 'var(--p)', color: 'var(--on-p)' }}>
          <PenIcon />
          Tonight
        </span>
        <span className="flex h-10 w-10 items-center justify-center" style={{ color: 'var(--c)' }}>
          <BookIcon />
        </span>
        <span className="flex h-10 w-10 items-center justify-center" style={{ color: 'var(--c)' }}>
          <MoonIcon />
        </span>
      </nav>
    </PhoneFrame>
  )
}

function PenIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 13l1-3.5L10.5 3a1.4 1.4 0 012 2L6 11.5 3 13z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}
function BookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M3 3.5h4.5A1.5 1.5 0 019 5v10a1.5 1.5 0 00-1.5-1.5H3v-10zM15 3.5h-4.5A1.5 1.5 0 009 5v10a1.5 1.5 0 011.5-1.5H15v-10z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}
function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M14.5 11A6 6 0 017 3.5a6 6 0 107.5 7.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}
