import type { Palette } from './types'

export const ORIGINAL: Palette = {
  id: 'original',
  shortName: 'Original',
  name: 'Original',
  swatches: [
    { role: 'primary', name: 'Leaf', hex: '#4FA36B' },
    { role: 'secondary', name: 'Sky', hex: '#6CC3EA' },
    { role: 'accent', name: 'Coral', hex: '#F0785A' },
    { role: 'canvas', name: 'Cream', hex: '#FBF3E2' },
    { role: 'ink', name: 'Ink', hex: '#1F2622' },
    { role: 'extra1', name: 'Sun', hex: '#F6C945' },
    { role: 'extra2', name: 'Lilac', hex: '#A99BD6' },
  ],
}

export const DEEP_GREEN: Palette = {
  id: 'deep-green',
  shortName: 'Deep green',
  name: 'Deep green, warm ground',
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
