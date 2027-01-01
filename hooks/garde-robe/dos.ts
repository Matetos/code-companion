import type { Pixel } from '../bot'
import { type Cosmetique, type Dessin, fixe, onde, voile } from './dessin'

// Derrière le corps, qui va de x 4 à 16 : on ne voit que ce qui dépasse. Jamais plus loin que x -1 et 21.
const miroir = (dessin: readonly Pixel[]): Pixel[] => dessin.map(([x, y, l, h, c]) => [20 - x - l, y, l, h, c])
const deuxCotes = (gauche: readonly Pixel[]): Pixel[] => [...gauche, ...miroir(gauche)]

/** Une aile en bandes verticales : chacune monte et descend un peu plus que la précédente, en s'éloignant du corps. */
const aile = (t: number, periode: number, ampleur: number, bandes: readonly (readonly [number, number, number, number, string])[]): Pixel[] =>
  bandes.map(([x, y, l, h, c]) => [x, y + ampleur * onde(t, periode) * ((4.4 - x) / 4.4), l, h, c])

const ange: Dessin = t =>
  deuxCotes(aile(t, 2400, 0.9, [[2.9, 5.6, 1.6, 5.2, '#ffffff'], [1.6, 4.6, 1.5, 5.4, '#ffffff'], [0.3, 4, 1.5, 4.6, '#f1f4fa'], [-0.8, 4, 1.2, 3.1, '#dde4f0'], [1.6, 9.2, 1.5, 0.8, '#cfd8e8'], [0.3, 7.8, 1.5, 0.8, '#cfd8e8']]))

const chauvesouris: Dessin = t =>
  deuxCotes(aile(t, 1500, 1.1, [[2.9, 5.6, 1.6, 4, '#7a3fa8'], [1.5, 4.8, 1.5, 5.2, '#6a3496'], [0.2, 4, 1.4, 3.9, '#7a3fa8'], [-1, 3.4, 1.3, 4.8, '#5a2b82'], [-1, 2.7, 0.7, 1, '#3d1c5c'], [-0.5, 3.7, 4.8, 0.5, '#3d1c5c']]))

const fee: Dessin = t => {
  const bat = 0.78 + 0.22 * onde(t, 1300)

  return deuxCotes(
    ([[2.9, 5, 3.2, '#9fe8ff', 0.75], [1.5, 3.4, 4.5, '#9fe8ff', 0.75], [0.1, 2.9, 3.3, '#d2b8ff', 0.75], [2.9, 9, 3, '#d2b8ff', 0.75], [1.5, 9.8, 2.8, '#ffc2ea', 0.8]] as const).map(([x, y, h, c, v]): Pixel => [4.4 - (4.4 - x) * bat, y, 1.45 * bat, h, voile(c, v)]),
  )
}

/** Deux petits réacteurs, qui ronronnent. */
const reacteur: Dessin = t => {
  const f = 1.2 + 0.5 * onde(t, 1100)

  return deuxCotes([
    [1.8, 5.7, 2.2, 1.6, '#e5484d'],
    [1.4, 7.2, 2.9, 4.8, '#aab5c6'],
    [1.4, 9.2, 2.9, 0.7, '#6f7b8e'],
    [1.8, 12, 2.1, 0.7, '#4b5462'],
    [1.9, 12.7, 1.9, f, '#ff9a2e'],
    [2.4, 12.7, 0.9, f * 0.6, '#ffe680'],
  ])
}

const CARAPACE: readonly Pixel[] = [
  [2.9, 4.1, 14.2, 9.4, '#3f8f4e'],
  [1.9, 5.5, 16.2, 6.6, '#3f8f4e'],
  [2.9, 4.1, 14.2, 0.7, '#63b56f'],
  [1.9, 5.5, 0.7, 6.6, '#c8b46a'],
  [17.4, 5.5, 0.7, 6.6, '#c8b46a'],
  [2.9, 12.8, 14.2, 0.8, '#c8b46a'],
  [1.9, 8.2, 2.2, 0.6, '#2a6b3a'],
  [15.9, 8.2, 2.2, 0.6, '#2a6b3a'],
]
const SAC: readonly Pixel[] = [[2.7, 4.3, 14.6, 8.4, '#2f8f86'], [2, 7.4, 1.2, 4.6, '#236d66'], [16.8, 7.4, 1.2, 4.6, '#236d66'], [2.7, 4.3, 14.6, 0.8, '#54bdb2'], [1.9, 3.2, 16.2, 1.3, '#e08a3c'], [1.9, 3.2, 0.8, 1.3, '#b5652a'], [17.3, 3.2, 0.8, 1.3, '#b5652a']]
const BRETELLES: readonly Pixel[] = [[5, 5, 1.1, 2, '#236d66'], [13.9, 5, 1.1, 2, '#236d66'], [5, 10.6, 1.1, 2.4, '#236d66'], [13.9, 10.6, 1.1, 2.4, '#236d66']]
/** Deux sabres croisés : on ne voit que les poignées, en haut, et les pointes, en bas. */
const SABRES = deuxCotes([[0.9, 0.9, 1.2, 1.3, '#5b5f86'], [1.7, 2, 1.2, 1.3, '#d8323c'], [2.5, 3.1, 1.2, 1.3, '#5b5f86'], [2.2, 4.2, 2.4, 0.7, '#ffc93c'], [2.6, 12, 1.4, 1.1, '#9fb0cc'], [1.7, 12.9, 1.2, 1.1, '#9fb0cc']])

/** La clé d'un jouet mécanique, qui tourne dans son flanc. */
const cle: Dessin = t => {
  const l = 0.35 + 1.5 * Math.abs(Math.cos((t / 2600) * 2 * Math.PI))

  return [[15.6, 6.9, 2.4, 0.8, '#b98212'], [18.3 - 0.35, 6.2 - l * 0.9, 1.3, l * 1.9 + 1.4, '#ffc93c'], [18.3, 6.2 - l * 0.45, 0.6, l * 0.8, '#8a5f0c'], [18.3, 7.4 + l * 0.15, 0.6, l * 0.8, '#8a5f0c']]
}

const queue: Dessin = t => {
  const b = onde(t, 1500)

  return [[15.4, 10.6, 2.4, 1.9, '#e0762e'], [16.8, 9 + 0.1 * b, 2.5, 3, '#e0762e'], [17.5 + 0.25 * b, 6.9, 2.6, 2.9, '#e0762e'], [17.6 + 0.55 * b, 5.2, 2.2, 2.3, '#f4f1ea'], [18.1 + 0.7 * b, 4.4, 1.2, 1, '#f4f1ea']]
}

/** Deux tentacules de chaque côté, en trois morceaux qui ondulent de plus en plus. */
const tentacules: Dessin = t =>
  deuxCotes(
    [0, 1].flatMap((i): Pixel[] =>
      [0, 1, 2].map((k): Pixel => {
        const pente = i === 0 ? -0.75 : 0.45

        return [2.7 - k * 1.5, 6.9 + i * 3.4 + k * pente + 0.32 * k * onde(t + i * 700 + k * 260, 2100), 1.75, 1.7 - k * 0.35, k === 1 ? '#b27ae8' : '#9a5bd6']
      }),
    ),
  )

export const DOS: Record<string, Cosmetique> = {
  cape: { nom: 'Cape', derriere: t => [[3, 6, 14, 7.6, '#c8283c'], [2.2 - 0.4 * onde(t, 1300), 9, 15.6, 5.4, '#a01d30']] },
  ange: { nom: 'Ailes d’ange', derriere: ange },
  chauvesouris: { nom: 'Chauve-souris', derriere: chauvesouris },
  fee: { nom: 'Ailes de fée', derriere: fee },
  reacteur: { nom: 'Réacteurs', derriere: reacteur },
  sac: { nom: 'Sac à dos', derriere: fixe(SAC), devant: fixe(BRETELLES) },
  carapace: { nom: 'Carapace', derriere: fixe(CARAPACE) },
  sabres: { nom: 'Sabres', derriere: fixe(SABRES), devant: fixe([[4, 11, 12, 0.9, '#2b2b38'], [9.2, 10.8, 1.6, 1.3, '#d8323c']]) },
  cle: { nom: 'Clé de jouet', derriere: cle },
  queue: { nom: 'Renard', derriere: queue },
  tentacules: { nom: 'Tentacules', derriere: tentacules },
}
