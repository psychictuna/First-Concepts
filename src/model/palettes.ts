import type { Palette } from './types'

/** Matches the palette in the screen recording: names only, no role labels. */
export const ORIGINAL: Palette = {
  id: 'original',
  shortName: 'Original',
  name: 'Original',
  showRoles: false,
  swatches: [
    { role: 'canvas', name: 'Canvas', hex: '#F7EEDB' },
    { role: 'ink', name: 'Ink', hex: '#202722' },
    { role: 'primary', name: 'Leaf', hex: '#93BE55' },
    { role: 'secondary', name: 'Sky', hex: '#69C7ED' },
    { role: 'extra1', name: 'Sun', hex: '#F5CB45' },
    { role: 'accent', name: 'Coral', hex: '#F27852' },
    { role: 'extra2', name: 'Lilac', hex: '#AAA2CE' },
  ],
}

export const DEEP_GREEN: Palette = {
  id: 'deep-green',
  shortName: 'Deep green',
  name: 'Deep green, warm ground',
  showRoles: true,
  swatches: [
    { role: 'primary', name: 'Forest green', hex: '#285C46' },
    { role: 'secondary', name: 'Sage', hex: '#A9BBA3' },
    { role: 'accent', name: 'Burnt coral', hex: '#D66B50' },
    { role: 'canvas', name: 'Warm cream', hex: '#F6F1E7' },
    { role: 'ink', name: 'Deep green-black', hex: '#202C26' },
  ],
}

export const DEEP_BLUE: Palette = {
  id: 'deep-blue',
  shortName: 'Deep blue',
  name: 'Deep blue, soft mineral',
  showRoles: true,
  swatches: [
    { role: 'primary', name: 'Mineral blue', hex: '#345B7A' },
    { role: 'secondary', name: 'Muted lavender', hex: '#B5AEC6' },
    { role: 'accent', name: 'Ochre', hex: '#C58A35' },
    { role: 'canvas', name: 'Pale stone', hex: '#F3F0E9' },
    { role: 'ink', name: 'Blue-black', hex: '#202B35' },
  ],
}

export const ROLE_LABEL: Record<string, string> = {
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
  canvas: 'Canvas',
  ink: 'Ink',
  extra1: 'Extra',
  extra2: 'Extra',
}

/** Role names as the agent writes them in the chat. */
export const CHAT_ROLE_LABEL: Record<string, string> = { ...ROLE_LABEL, primary: 'Primary brand' }
