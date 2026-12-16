import { useId } from 'react'

const fill = (value: string) => ({ fill: value })

// Arched window: straight sides, round top.
const arch = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} H${x} Z`

/**
 * A window at dusk with a hill and a moon. Every fill reads a palette
 * variable, so it recolors with the palette and crossfades with CSS.
 */
export function DuskWindow({ className }: { className?: string }) {
  const clipId = `pane-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg viewBox="0 0 240 220" className={`tok-svg ${className ?? ''}`} aria-hidden="true" focusable="false">
      {/* Wall */}
      <rect x="0" y="0" width="240" height="220" rx="22" style={fill('color-mix(in srgb, var(--s) 24%, var(--c))')} />
      {/* Frame */}
      <path d={arch(58, 18, 124, 172)} style={fill('var(--i)')} />
      <clipPath id={clipId}>
        <path d={arch(66, 26, 108, 158)} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        {/* Sky fades from high to low */}
        <rect x="60" y="20" width="120" height="170" style={fill('var(--sky-high)')} />
        <rect x="60" y="96" width="120" height="94" style={fill('var(--s)')} />
        {/* Moon */}
        <circle cx="140" cy="72" r="15" style={fill('var(--moon)')} />
        {/* Stars */}
        <circle cx="92" cy="62" r="2" style={fill('var(--c)')} />
        <circle cx="108" cy="46" r="1.5" style={fill('var(--c)')} />
        <circle cx="114" cy="84" r="1.5" style={fill('var(--c)')} />
        {/* Far hill, then near hill */}
        <path d="M60 150 C 92 118, 128 116, 180 136 V190 H60 Z" style={fill('var(--hill-back)')} />
        <path d="M60 172 C 96 140, 150 146, 180 160 V190 H60 Z" style={fill('var(--p)')} />
      </g>
      {/* Mullions */}
      <rect x="118" y="26" width="4" height="158" style={fill('var(--i)')} />
      <rect x="66" y="108" width="108" height="4" style={fill('var(--i)')} />
      {/* Sill */}
      <rect x="44" y="186" width="152" height="12" rx="6" style={fill('var(--i)')} />
    </svg>
  )
}
