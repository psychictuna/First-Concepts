import type { Change } from './changes'
import { getInUseSet } from './doc'
import { DEEP_BLUE, DEEP_GREEN } from './palettes'
import type { CanvasDoc, Palette } from './types'

/** One option the agent suggests: a name, its text, and the changes it makes. */
export interface Option {
  id: string
  /** Full name, such as "Deep green, warm ground". */
  name: string
  /** Short name for tight spots, such as "Deep green". */
  shortName: string
  text: string
  /** The line shown after "Use this", such as "Now using Deep green, warm ground." */
  doneText: string
  changes: Change[]
  /** Colors to show in the card's strip and the chat: the option's palette. */
  palette: Palette
}

/**
 * How "Keep both" works for a proposal.
 * copies: each option becomes its own new set beside the original.
 * merge: options don't compete, so all their changes apply directly.
 */
export type KeepBothMode = 'copies' | 'merge'

export interface Proposal {
  id: string
  /** What the person sends. */
  prompt: string
  /** The short status shown while the reply is prepared. */
  thinking: string
  intro: string
  outro?: string
  options: Option[]
  keepBoth: KeepBothMode
}

/** Scene 1: two palettes for the set in use. Both change the same zone. */
export function paletteProposal(doc: CanvasDoc): Proposal {
  const setId = getInUseSet(doc).id
  const option = (id: string, palette: Palette, text: string): Option => ({
    id,
    name: palette.name,
    shortName: palette.shortName,
    text,
    doneText: `Now using ${palette.name}.`,
    palette,
    changes: [{ kind: 'palette', setId, palette }],
  })
  return {
    id: 'palettes',
    prompt: 'I want this to feel more mature, with a clear primary, secondary and accent. Show me two directions.',
    thinking: 'Exploring two directions',
    intro:
      'The current palette has seven bright colors with equal weight. Giving one color clear authority and the others quieter jobs makes the system feel more considered. Here are two directions, previewed on the canvas.',
    options: [
      option(
        'deep-green',
        DEEP_GREEN,
        'Keeps the link to nature with more depth. Forest green leads, sage holds quieter surfaces and coral appears once per screen.',
      ),
      option(
        'deep-blue',
        DEEP_BLUE,
        'Moves away from the usual wellness greens. Mineral blue leads, lavender stays in the background and ochre marks one highlight per screen.',
      ),
    ],
    keepBoth: 'copies',
  }
}

/** Scene 2: one accent, two places. Each option changes a different zone. */
export function accentProposal(doc: CanvasDoc): Proposal {
  const set = getInUseSet(doc)
  return {
    id: 'accent',
    prompt: 'Give the accent one clear job. Show me two places it could live.',
    thinking: 'Looking for places the accent could live',
    intro: 'Right now the accent only lives in the palette. Here are two single jobs it could do.',
    options: [
      {
        id: 'moon',
        name: 'The moon',
        shortName: 'The moon',
        text: 'On the Welcome screen, the moon in the illustration takes the accent color. Nothing else changes.',
        doneText: 'The moon now carries the accent.',
        palette: set.palette,
        changes: [{ kind: 'moon', setId: set.id, moonUsesAccent: true }],
      },
      {
        id: 'tonight',
        name: 'Tonight’s entry',
        shortName: 'Tonight’s entry',
        text: 'On the Journal screen, a small accent marker appears beside the newest entry.',
        doneText: 'Tonight’s entry now carries the accent.',
        palette: set.palette,
        changes: [{ kind: 'journalMarker', showNewestMarker: true }],
      },
    ],
    outro: 'These two don’t compete, so you can keep both.',
    keepBoth: 'merge',
  }
}
