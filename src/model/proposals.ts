import type { Change } from './changes'
import { getInUseSet } from './doc'
import { DEEP_BLUE, DEEP_GREEN } from './palettes'
import type { CanvasDoc, Palette, Swatch } from './types'

/** One option the agent suggests: a name, its text, and the changes it makes. */
export interface Option {
  id: string
  /** Full name, such as "Deep green, warm ground". */
  name: string
  /** Short name for tight spots, such as "Deep green". */
  shortName: string
  /** Follows the bold name in the chat. */
  text: string
  /** Chat paragraph after the colour list, if any. */
  after?: string
  /** The sentence on the card while this option is shown. */
  cardText: string
  /** The line shown after Accept, such as "Now using Deep green, warm ground." */
  doneText: string
  changes: Change[]
  /** Colors to show in the card's strip and the chat: the option's palette. */
  palette: Palette
}

export interface Proposal {
  id: string
  /** What the person sends. */
  prompt: string
  /** The block mentioned in the prompt, shown as a chip. */
  mention: string
  /** When the prompt was sent, as the chat shows it. */
  sentAt: string
  /** Status lines while the agent thinks, in order, each with how long it shows. */
  thinkingSteps: { label: string; ms: number }[]
  intro: string
  /** The sentence on the card at the base stop. */
  baseCardText: string
  outro?: string
  options: Option[]
}

/** The one scene: two palettes for the set in use. Only the colours card changes. */
export function paletteProposal(doc: CanvasDoc): Proposal {
  const setId = getInUseSet(doc).id
  const option = (id: string, palette: Palette, text: string, after: string, cardText: string): Option => ({
    id,
    name: palette.name,
    shortName: palette.shortName,
    text,
    after,
    cardText,
    doneText: `Now using ${palette.name}.`,
    palette,
    changes: [{ kind: 'palette', setId, palette }],
  })
  return {
    id: 'palettes',
    mention: 'Design system colours',
    sentAt: 'Today, 10:14 AM',
    prompt:
      'I want to explore design systems that are a little more mature and a little more nuanced (ie with primary, secondary, and accent colors) with a strong brand color. Ideate 2 directions to directly change this.',
    thinkingSteps: [
      { label: 'Planning a response', ms: 1200 },
      { label: 'Using the ideation playbook', ms: 1200 },
      { label: 'Considering palette hierarchy', ms: 1600 },
    ],
    intro:
      'The current palette has seven appealing colours, but several are equally vivid. Giving one colour clear authority, and the others quieter jobs, would make the system feel more considered.',
    baseCardText: 'Keep the original colours and close this preview.',
    options: [
      option(
        'deep-green',
        DEEP_GREEN,
        'Keep the connection to nature, but give it more depth. This feels calm and grounded without losing the existing warmth.',
        'Use forest green for primary buttons and key brand moments. Sage can distinguish secondary surfaces; coral becomes an occasional point of emphasis rather than a competing voice.',
        'Recolour the design system in forest green, with sage and burnt coral.',
      ),
      option(
        'deep-blue',
        DEEP_BLUE,
        'Move away from the expected greens of wellbeing. This direction feels more reflective and editorial, with a stronger contrast between the brand colour and its supporting tones.',
        'Use mineral blue as the recognisable anchor, lavender for quieter surfaces, and ochre sparingly for highlights. Both directions would need contrast testing across text, buttons and states before implementation.',
        'Recolour the design system in mineral blue, with lavender and ochre.',
      ),
    ],
  }
}

// ---------- Writing the reply out ----------

/** How fast the reply writes itself out. */
export const MS_PER_WORD = 16

export function wordCount(text: string): number {
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length
}

/** The first n words of a text. */
export function firstWords(text: string, n: number): string {
  if (n <= 0) return ''
  return text.trim().split(/\s+/).slice(0, n).join(' ')
}

/** The reply as it reads, piece by piece, in the order it is written out. */
export function replyPieces(p: Proposal, roleLabel: (role: string) => string): string[] {
  const pieces = [p.intro]
  for (const o of p.options) {
    pieces.push(`${o.name}: ${o.text}`)
    for (const s of listedSwatches(o)) pieces.push(`${roleLabel(s.role)}: ${s.name} ${s.hex}`)
    if (o.after) pieces.push(o.after)
  }
  if (p.outro) pieces.push(p.outro)
  return pieces
}

/** The colours the chat lists for an option. */
export function listedSwatches(o: Option): Swatch[] {
  return o.changes.some((c) => c.kind === 'palette') ? o.palette.swatches : []
}
