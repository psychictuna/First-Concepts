import type { Change } from './changes'
import { getInUseSet } from './doc'
import { DEEP_BLUE, DEEP_GREEN } from './palettes'
import { mixHex } from './tokens'
import type { CanvasDoc, Hex, Palette, Role, Swatch } from './types'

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
  /** Roles the chat lists for this option. All of them when left out. */
  listRoles?: Role[]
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

/** Scene 1: two palettes for the set in use. Both change the same zone. */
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

/** Scene 2: two quieter accents for the set in use. Like scene 1, only the colours card changes. */
export function accentProposal(doc: CanvasDoc): Proposal {
  const set = getInUseSet(doc)
  const base = set.palette
  const accent = base.swatches.find((s) => s.role === 'accent')!
  const canvas = base.swatches.find((s) => s.role === 'canvas')!
  const ink = base.swatches.find((s) => s.role === 'ink')!
  const lower = accent.name.charAt(0).toLowerCase() + accent.name.slice(1)
  const variant = (id: string, name: string, swatchName: string, hex: Hex, text: string, cardText: string): Option => {
    // The set keeps its own name in front, such as "Deep green, softer accent".
    const paletteName = `${base.shortName}, ${name.toLowerCase()}`
    const palette: Palette = {
      id: `${base.id}-${id}`,
      name: paletteName,
      // The card heading reads "Design system colours: Softer accent".
      shortName: name,
      showRoles: base.showRoles,
      swatches: base.swatches.map((s) => (s.role === 'accent' ? { ...s, name: swatchName, hex } : s)),
    }
    return {
      id,
      name,
      shortName: name,
      text,
      cardText,
      listRoles: ['accent'],
      doneText: `Now using ${paletteName}.`,
      palette,
      changes: [{ kind: 'palette', setId: set.id, palette }],
    }
  }
  return {
    id: 'accent',
    mention: 'Design system colours',
    sentAt: 'Today, 10:21 AM',
    prompt: 'Keep the accent, but make it quieter. Show me two options.',
    thinkingSteps: [
      { label: 'Planning a response', ms: 1200 },
      { label: 'Softening the accent', ms: 1800 },
    ],
    intro: 'Right now the accent is about as loud as the primary. Here are two quieter versions that keep its job.',
    baseCardText: 'Keep the accent as it is and close this preview.',
    options: [
      variant(
        'softer',
        'Softer accent',
        `Soft ${lower}`,
        mixHex(accent.hex, canvas.hex, 0.35),
        'Mix the accent about a third of the way toward the canvas. It still marks one highlight per screen, but sits closer to the surfaces around it.',
        'Soften the accent toward the canvas.',
      ),
      variant(
        'deeper',
        'Deeper accent',
        `Deep ${lower}`,
        mixHex(accent.hex, ink.hex, 0.25),
        'Take the accent a quarter of the way toward the ink. It keeps its warmth, with less glare against the canvas.',
        'Deepen the accent toward the ink.',
      ),
    ],
    outro: 'Both keep the rest of the palette as it is.',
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
  if (!o.changes.some((c) => c.kind === 'palette')) return []
  return o.listRoles ? o.palette.swatches.filter((s) => o.listRoles!.includes(s.role)) : o.palette.swatches
}
