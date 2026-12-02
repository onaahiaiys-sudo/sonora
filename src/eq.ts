import type { Eq } from './types'

export const EQ_FREQS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
export const EQ_LABELS = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k']

export const PRESETS: Record<string, number[]> = {
  Plano: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Reforço de graves': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  'Reforço de agudos': [0, 0, 0, 0, 0, 1, 3, 4, 5, 6],
  Vocal: [-2, -2, -1, 1, 3, 4, 3, 1, 0, -1],
  Rock: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5],
  Pop: [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2],
  Clássica: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4],
  Eletrônica: [5, 4, 1, 0, -2, 2, 1, 2, 4, 5],
  'Hip-hop': [5, 5, 3, 3, -1, -1, 1, -1, 2, 3],
  Acústico: [4, 4, 3, 1, 1, 1, 3, 3, 3, 2],
}

export const DEFAULT_EQ: Eq = { on: false, preset: 'Plano', gains: PRESETS.Plano, mono: false, normalize: false, level: 'normal' }
