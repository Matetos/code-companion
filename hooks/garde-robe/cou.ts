import type { Pixel } from '../bot'
import { art, bond, type Cosmetique, fixe, onde, voile } from './dessin'

// Il n'a pas de cou : tout se porte sous les yeux, entre y 10,6 et 13,5.
const C = 0.75

const FLEURS = ['#ff6fa3', '#ffd84d', '#ff8c4a', '#b07cff', '#ff6fa3', '#4fd0c0', '#ffd84d'] as const
const CREUX = [0, 0.7, 1.15, 1.3, 1.15, 0.7, 0] as const

const collier = (c: string, h = 0.7): Pixel[] => [[4, 10.6, 1.4, h, c], [5.2, 11, 1.7, h, c], [6.7, 11.4, 6.6, h, c], [13.1, 11, 1.7, h, c], [14.6, 10.6, 1.4, h, c]]

const MEDAILLE: readonly Pixel[] = [
  [7.4, 10.2, 1.7, 0.9, '#2f6fd6'],
  [8.2, 11, 1.7, 0.9, '#2f6fd6'],
  [10.9, 10.2, 1.7, 0.9, '#d8323c'],
  [10.1, 11, 1.7, 0.9, '#d8323c'],
  [9.5, 11, 1, 0.9, '#f4f6fa'],
  [8.6, 12, 2.8, 2.2, '#ffc93c'],
  [8.9, 11.7, 2.2, 2.8, '#ffc93c'],
  [9.7, 12.3, 0.7, 1.6, '#c98a12'],
  [9.3, 12.3, 0.5, 0.5, '#fff0b8'],
]
const HERMINE: readonly Pixel[] = [
  [2.9, 10.3, 14.2, 2, '#f7f4ee'],
  ...[3.3, 6.2, 9, 11.9, 14.7].map((x): Pixel => [x, 12.2, 2, 0.7, '#f7f4ee']),
  ...([[4.3, 10.7], [6.4, 11.5], [12.9, 11.5], [15, 10.7]] as const).map(([x, y]): Pixel => [x, y, 0.55, 1.1, '#2b2733']),
  [8.9, 10.8, 2.2, 1.7, '#ffc93c'],
  [9.5, 11.2, 1, 0.9, '#e5484d'],
]
const BANDANA = art(4, 10.5, C, { R: '#d8323c', w: '#ffd9dc', r: '#a81f2b' }, ['RRRRRRRRRRRRRRRR', '.RRwRRRRwRRRwRR.', '...RRRwRRRwRR...', '.....RRRRRR.....'])
const STETHO: readonly Pixel[] = [
  ...[[4.6, 10.1, 0.65, 1], [5, 10.8, 1.7, 0.65], [6.5, 11.3, 1.9, 0.65], [8.2, 11.8, 3.6, 0.65], [11.6, 11.3, 1.9, 0.65], [13.3, 10.8, 1.7, 0.65], [14.75, 10.1, 0.65, 1], [9.7, 12.3, 0.65, 1]].map(([x, y, l, h]): Pixel => [x ?? 0, y ?? 0, l ?? 0, h ?? 0, '#2c6e8f']),
  [8.7, 13.2, 2.6, 1.7, '#dfe6f0'],
  [9.1, 12.9, 1.8, 2.3, '#dfe6f0'],
  [9.4, 13.4, 1.2, 1.3, '#8fa0b8'],
]

export const COU: Record<string, Cosmetique> = {
  noeud: { nom: 'Nœud papillon', devant: fixe([[7.4, 11.3, 2, 1.7, '#d9475a'], [10.6, 11.3, 2, 1.7, '#d9475a'], [9.3, 11.7, 1.4, 0.9, '#a01d30']]) },
  cravate: {
    nom: 'Cravate',
    devant: t => {
      const bal = 0.18 * onde(t, 2100)

      return [[8.9, 10.5, 2.2, 1, '#1f4fa0'], [9.2 + bal * 0.5, 11.5, 1.6, 1.4, '#2f6fd6'], [8.9 + bal, 12.9, 2.2, 1.5, '#2f6fd6'], [9.4 + bal, 14.4, 1.2, 0.6, '#2f6fd6'], [9.1 + bal * 0.7, 12.3, 1.9, 0.45, '#ffd84d']]
    },
  },
  echarpe: {
    nom: 'Écharpe',
    devant: t => {
      const bal = 0.25 * onde(t, 1800)

      return [
        [3.6, 10.5, 12.8, 1.8, '#d8323c'],
        ...[5.2, 8.4, 11.6].map((x): Pixel => [x, 10.5, 1.3, 1.8, '#f4f1ea']),
        [12.9 + bal * 0.4, 11.8, 2.2, 1.9, '#b0222e'],
        [12.9 + bal, 13.6, 2.2, 0.8, '#f4f1ea'],
        [12.9 + bal, 14.3, 2.2, 0.9, '#b0222e'],
      ]
    },
  },
  medaille: { nom: 'Médaille', devant: fixe(MEDAILLE) },
  fleurs: { nom: 'Collier de fleurs', devant: t => FLEURS.flatMap((c, i): Pixel[] => [[4 + i * 1.75, 10.5 + (CREUX[i] ?? 0) + 0.1 * onde(t + i * 190, 1700), 1.6, 1.6, c], [4.55 + i * 1.75, 11.05 + (CREUX[i] ?? 0) + 0.1 * onde(t + i * 190, 1700), 0.5, 0.5, '#fff6d6']]) },
  grelot: {
    nom: 'Grelot',
    devant: t => {
      const x = 0.35 * onde(t, 1100)

      return [...collier('#c8283c'), [8.7 + x, 12, 2.6, 1.9, '#ffc93c'], [9.1 + x, 11.7, 1.8, 2.5, '#ffc93c'], [8.7 + x, 12.9, 2.6, 0.35, '#b98212'], [9.7 + x, 13.1, 0.6, 0.8, '#6b4a10']]
    },
  },
  bandana: { nom: 'Bandana', devant: fixe(BANDANA) },
  hermine: { nom: 'Col d’hermine', devant: fixe(HERMINE) },
  chaine: {
    nom: 'Chaîne en or',
    devant: t => {
      const eclat = bond(t, 2400) ** 6

      return [
        ...[[4.2, 10.5], [5.3, 11.1], [6.5, 11.6], [7.7, 12], [11.4, 12], [12.6, 11.6], [13.8, 11.1], [14.9, 10.5]].map(([x, y], i): Pixel => [x ?? 0, y ?? 0, 0.95, 0.75, i % 2 === 0 ? '#ffc93c' : '#e0a01e']),
        [8.7, 12.1, 2.6, 2.2, '#ffc93c'],
        [9.3, 12.6, 1.4, 1.2, '#b98212'],
        [9.75, 11.6, 0.5, 3.1, voile('#fff6d0', eclat)],
        [8.5, 13, 3, 0.5, voile('#fff6d0', eclat)],
      ]
    },
  },
  docteur: { nom: 'Stéthoscope', devant: fixe(STETHO) },
  guirlande: {
    nom: 'Guirlande',
    devant: t => [
      [4, 10.6, 2.2, 0.5, '#2f7d4f'],
      [6, 11.1, 8, 0.5, '#2f7d4f'],
      [13.8, 10.6, 2.2, 0.5, '#2f7d4f'],
      ...(['#ff5f5f', '#ffd84d', '#4aa8ff', '#ff7ac0', '#7de0a0'] as const).flatMap((c, i): Pixel[] => {
        const x = 4.4 + i * 2.55
        const y = 11.2 + ([0, 0.7, 0.9, 0.7, 0][i] ?? 0)
        const p = 0.5 + 0.5 * onde(t + i * 520, 2600)

        return [[x - 0.35, y - 0.3, 1.8, 1.9, voile(c, 0.1 + 0.3 * p)], [x, y, 1.1, 1.3, voile(c, 0.72 + 0.28 * p)]]
      }),
    ],
  },
}
