import type { CSSProperties } from 'react'
import type { Hex, Palette, Role } from './types'

export function swatchFor(palette: Palette, role: Role): Hex | undefined {
  return palette.swatches.find((s) => s.role === role)?.hex
}

function channel(v: number): number {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export function luminance(hex: Hex): number {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

export function contrast(a: Hex, b: Hex): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * Turns a palette into the CSS variables every sample screen reads.
 * Text on Primary is whichever of Canvas or Ink reads better, so the original
 * gets Ink on Leaf and both directions get Canvas on Primary.
 * Palettes without extras fall back to quieter core colors.
 */
export function paletteVars(palette: Palette): CSSProperties {
  const get = (role: Role) => swatchFor(palette, role)
  const primary = get('primary') ?? '#000000'
  const canvas = get('canvas') ?? '#ffffff'
  const ink = get('ink') ?? '#000000'
  const onPrimary = contrast(canvas, primary) >= contrast(ink, primary) ? canvas : ink
  const extra1 = get('extra1')
  const extra2 = get('extra2')
  const mixedHill = 'color-mix(in srgb, var(--s) 55%, var(--p))'
  return {
    '--p': primary,
    '--s': get('secondary') ?? primary,
    '--a': get('accent') ?? primary,
    '--c': canvas,
    '--i': ink,
    '--on-p': onPrimary,
    // Illustration and decoration slots.
    '--sky-high': extra2 ?? 'color-mix(in srgb, var(--s) 45%, var(--i))',
    '--hill-back': extra2 ?? mixedHill,
    '--pop-1': extra1 ?? 'var(--s)',
    '--pop-2': extra2 ?? 'var(--s)',
    '--pop-3': get('secondary') ?? primary,
  } as CSSProperties
}

/** Mixes two colours: t = 0 gives a, t = 1 gives b. */
export function mixHex(a: Hex, b: Hex, t: number): Hex {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (n: number, shift: number) => (n >> shift) & 255
  const mix = (shift: number) => Math.round(ch(pa, shift) + (ch(pb, shift) - ch(pa, shift)) * t)
  const out = (mix(16) << 16) | (mix(8) << 8) | mix(0)
  return `#${out.toString(16).padStart(6, '0').toUpperCase()}`
}
