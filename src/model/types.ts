// All app state lives here as plain data. Components only read it.

export type Hex = `#${string}`

/** The five core roles every palette must fill. */
export type CoreRole = 'primary' | 'secondary' | 'accent' | 'canvas' | 'ink'
/** Extra colors only the original palette has. */
export type ExtraRole = 'extra1' | 'extra2'
export type Role = CoreRole | ExtraRole

export interface Swatch {
  role: Role
  name: string
  hex: Hex
}

export interface Palette {
  id: string
  /** Short name used for labels, such as "Deep green". */
  shortName: string
  /** Full name used in the chat and the card, such as "Deep green, warm ground". */
  name: string
  /** Show "Primary: Forest green" rather than just "Forest green". */
  showRoles: boolean
  swatches: Swatch[]
}

export type ZoneId = 'system' | 'screens'

/** One palette card plus the Welcome screen that uses it. */
export interface DesignSet {
  id: string
  palette: Palette
  /** Earlier palettes this set used, newest first. */
  history: Palette[]
  /** Scene 2, option 1: the moon takes the accent color. */
  moonUsesAccent: boolean
}

export interface JournalScreen {
  /** Scene 2, option 2: an accent marker beside the newest entry. */
  showNewestMarker: boolean
}

/** Saved canvas content. Previews never write to this. */
export interface CanvasDoc {
  sets: DesignSet[]
  inUseSetId: string
  journal: JournalScreen
}

/** Every item on the canvas, by kind. Ids are stable so shapes can follow them. */
export type CanvasItem =
  | { kind: 'zone'; id: string; zone: ZoneId; title: string }
  | { kind: 'palette'; id: string; zone: ZoneId; setId: string }
  | { kind: 'welcome'; id: string; zone: ZoneId; setId: string }
  | { kind: 'journal'; id: string; zone: ZoneId }
  | { kind: 'setFrame'; id: string; zone: ZoneId; setId: string }

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type PlacedItem = CanvasItem & Rect
