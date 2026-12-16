import { ROLE_LABEL } from '../model/palettes'
import type { Palette } from '../model/types'

const MAX_ROWS = 7

/**
 * Swatches on top, then one row per color. The card always reserves room
 * for seven rows, so switching between palettes never resizes it.
 */
export function PaletteCard({ palette }: { palette: Palette }) {
  const rows = palette.swatches
  return (
    <div
      className="tok flex h-full w-full flex-col rounded-[18px] bg-white p-4 text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_24px_rgba(0,0,0,0.05)]"
      aria-label={`Palette: ${palette.name}`}
      role="group"
    >
      <div className="flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold">Colors</h3>
        <span className="text-[12px] text-neutral-500">{palette.shortName}</span>
      </div>
      <div className="mt-3 flex h-12 overflow-hidden rounded-xl" aria-hidden="true">
        {rows.map((s) => (
          <span key={s.role} className="block h-full flex-1" style={{ backgroundColor: s.hex }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-col">
        {Array.from({ length: MAX_ROWS }, (_, i) => {
          const s = rows[i]
          return (
            <li key={i} className={`flex h-[38px] items-center gap-3 text-[13px] ${s && i > 0 ? 'border-t border-neutral-100' : ''}`}>
              {s ? (
                <>
                  <span
                    className="block h-4 w-4 shrink-0 rounded-[5px] ring-1 ring-black/10 ring-inset"
                    style={{ backgroundColor: s.hex }}
                  />
                  <span className="w-[64px] shrink-0 text-[12px] text-neutral-500">{ROLE_LABEL[s.role]}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                  <span className="shrink-0 font-mono text-[12px] text-neutral-500 tabular-nums">{s.hex}</span>
                </>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
