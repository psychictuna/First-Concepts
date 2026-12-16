import type { ReactNode } from 'react'
import { ROLE_LABEL } from '../model/palettes'
import type { Palette } from '../model/types'

const PER_ROW = 6

/**
 * The palette block, formatted like the design system colours block:
 * a violet heading, a gray card with swatch tiles and an add tile,
 * then one row per color with its name and hex. The gray card fits its colours,
 * as in the reference; the canvas keeps room below it so nothing else moves.
 */
export function PaletteCard({
  palette,
  headingExtra,
  wrapCard = (card) => card,
}: {
  palette: Palette
  headingExtra?: ReactNode
  /** Wraps the gray card, so the canvas can mark it during a preview. */
  wrapCard?: (card: ReactNode) => ReactNode
}) {
  const tiles = palette.swatches
  const firstRow = tiles.slice(0, PER_ROW)
  const secondRow = tiles.slice(PER_ROW)
  const heading = palette.id === 'original' ? 'Design system colours' : `Design system colours: ${palette.shortName}`
  return (
    <div className="tok flex h-full w-full flex-col" role="group" aria-label={`${heading}. ${palette.name}`}>
      <div className="flex h-7 items-center justify-between gap-2">
        <h3 className="truncate text-[16px] font-semibold text-accent-ui">{heading}</h3>
        {headingExtra}
      </div>
      <div className="mt-3">
        {wrapCard(
          <div className="flex flex-col rounded-[10px] bg-[#E8E8E6] p-6">
            <div className="flex flex-col gap-2.5">
              <div className="flex gap-2.5">
                {firstRow.map((s) => (
                  <Tile key={s.role} hex={s.hex} />
                ))}
              </div>
              <div className="flex gap-2.5">
                {secondRow.map((s) => (
                  <Tile key={s.role} hex={s.hex} />
                ))}
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-dashed border-black/10 text-[24px] leading-none font-light text-neutral-500"
                  aria-hidden="true"
                >
                  +
                </span>
              </div>
            </div>
            <ul className="mt-6 flex flex-col">
              {tiles.map((s) => (
                <li key={s.role} className="flex h-10 items-center gap-3 px-1">
                  <span
                    className="block h-4 w-4 shrink-0 rounded-[4px] ring-1 ring-black/5 ring-inset"
                    style={{ backgroundColor: s.hex }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[15px] text-neutral-900">
                    {palette.showRoles ? `${ROLE_LABEL[s.role]}: ${s.name}` : s.name}
                  </span>
                  <span className="shrink-0 rounded-md bg-[#EEF3FA] px-2 py-1 font-mono text-[13px] text-[#3D4A5C]">{s.hex}</span>
                </li>
              ))}
            </ul>
          </div>,
        )}
      </div>
    </div>
  )
}

function Tile({ hex }: { hex: string }) {
  return (
    <span
      className="block h-12 w-12 rounded-[10px] shadow-[0_0_0_2px_rgba(255,255,255,0.7),0_1px_3px_rgba(0,0,0,0.12)]"
      style={{ backgroundColor: hex }}
    />
  )
}
