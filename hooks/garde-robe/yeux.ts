import type { Allure, Pixel } from '../bot'
import { art, BLANC, borner, type Cosmetique, decaler, type Dessin, NOIR, onde, voile } from './dessin'

// Les yeux sont en x 7 et 13, y 8,3. Ce qui se porte devant suit le regard, un peu moins loin que lui.
const suivre = (dessin: readonly Pixel[], a: Allure) => decaler(dessin, a.rx * 0.45, a.ry * 0.7)
const pose = (dessin: readonly Pixel[]): Dessin => (_, a) => suivre(dessin, a)

const MONTURE = '#2b2b33'
const cadre = (x: number, y: number, l: number, h: number, c: string, e = 0.45): Pixel[] => [[x, y, l, e, c], [x, y + h - e, l, e, c], [x, y, e, h, c], [x + l - e, y, e, h, c]]

const SOLEIL: readonly Pixel[] = [
  [4, 6.7, 12, 0.7, NOIR],
  [4.6, 6.9, 4.8, 2.6, NOIR],
  [5.1, 9.4, 3.8, 0.6, NOIR],
  [10.6, 6.9, 4.8, 2.6, NOIR],
  [11.1, 9.4, 3.8, 0.6, NOIR],
  [5.2, 7.4, 1.5, 0.5, '#7f93ad'],
  [5.2, 7.9, 0.6, 0.6, '#7f93ad'],
  [11.2, 7.4, 1.5, 0.5, '#7f93ad'],
  [11.2, 7.9, 0.6, 0.6, '#7f93ad'],
]
const PIXELS = art(3.4, 6.6, 0.78, { N: NOIR, W: '#f4f6fa' }, ['NNNNNNNNNNNNNNNNN', '.NNWWNNN.NNWWNNN.', '.NWWNNNN.NWWNNNN.', '..NNNNN...NNNNN..'])
const COEUR = { R: '#ff4f7b', w: '#ffc2d0', b: '#c92f5c' }
const COEURS = [...art(4.5, 6.3, 0.72, COEUR, ['RRR.RRR', 'RwRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...']), ...art(10.5, 6.3, 0.72, COEUR, ['RRR.RRR', 'RwRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...']), [9.3, 7.4, 1.4, 0.5, '#c92f5c'] as Pixel]
/** Une étoile à cinq branches, `x` et `y` au coin. */
const etoile = (x: number, y: number): Pixel[] => ([[2.3, 0, 0.75, 1, '#ffc93c'], [1.5, 0.75, 2.3, 3, '#ffc93c'], [0, 1.5, 5.3, 0.8, '#ffc93c'], [0.8, 2.25, 1.5, 2.3, '#ffc93c'], [3, 2.25, 1.5, 2.3, '#ffc93c'], [1.5, 1.5, 0.75, 0.75, '#fff3c4']] as const).map(([a, b, l, h, c]) => [x + a, y + b, l, h, c])
const ETOILES = [...etoile(4.3, 5.9), ...etoile(10.4, 5.9), [9.4, 7.5, 1.2, 0.5, '#e0a01e'] as Pixel]
const TROIS_D: readonly Pixel[] = [
  [3.9, 6.4, 12.2, 3.9, '#f4f6fa'],
  [4.9, 7.1, 4.1, 2.5, '#e5484d'],
  [11, 7.1, 4.1, 2.5, '#2f8fe8'],
  [9.4, 9.5, 1.2, 0.9, '#c4ccd9'],
  [5.3, 7.4, 1.2, 0.5, '#ffb0b2'],
  [11.4, 7.4, 1.2, 0.5, '#a8d4ff'],
]
/** Le masque de ski laisse voir les yeux à travers ses reflets. */
const SKI: readonly Pixel[] = [
  [3.4, 7.2, 0.9, 1.9, '#5b6384'],
  [15.7, 7.2, 0.9, 1.9, '#5b6384'],
  ...cadre(4.2, 6, 11.6, 4.7, '#f4f6fa', 0.7),
  [4.9, 6.7, 10.2, 3.3, voile('#ff9a2e', 0.45)],
  [5.5, 7, 2.6, 0.6, voile(BLANC, 0.75)],
  [12, 9.1, 2.4, 0.5, voile(BLANC, 0.45)],
]
const PLONGEE: readonly Pixel[] = [...cadre(4.1, 6, 11.8, 4.6, '#1f8fb8', 0.75), [4.8, 6.7, 10.4, 3.2, voile('#7fd8ff', 0.4)], [9.2, 9.7, 1.6, 1.6, '#1f8fb8'], [5.4, 7, 2, 0.6, voile(BLANC, 0.8)]]
/** Un loup de tissu, troué pour les yeux, dont les pans flottent derrière. */
const LOUP = '#2f5bd0'
const MASQUE: readonly Pixel[] = [[4, 6, 12, 1, LOUP], [4, 9.7, 12, 0.9, LOUP], [4, 6.9, 1.5, 2.9, LOUP], [8.5, 6.9, 3, 2.9, LOUP], [14.5, 6.9, 1.5, 2.9, LOUP]]

const TUBA: readonly Pixel[] = [[16.1, 2.8, 1, 7.6, '#ffc93c'], [16.1, 2, 1, 0.9, '#e5484d'], [13.2, 10.9, 3.9, 0.9, '#ffc93c'], [16.1, 10, 1, 1.8, '#ffc93c']]

/** Une paupière et trois cils sur chaque œil ; ils descendent avec la paupière. */
const cils: Dessin = (_, a) => {
  const y = 8.5 - 1.15 * borner(a.yeux, 0.2, 1.5) + a.ry

  return [7, 13].flatMap((x, i): Pixel[] => {
    const cote = i === 0 ? -1 : 1
    const cx = x + a.rx

    // La paupière, et la pointe qui dépasse sur le côté.
    return [[cx - 1.1, y - 0.35, 2.2, 0.55, NOIR], ...[-0.85, 0, 0.85].map((d): Pixel => [cx + d - 0.22, y - 0.85, 0.44, 0.55, NOIR]), [cx + cote * 1.35 - 0.3, y - 0.6, 0.6, 0.5, NOIR]]
  })
}

/** Ses yeux pendent au bout de ressorts, et se balancent. */
const ressorts: Dessin = (t, a) =>
  [7, 13].flatMap((x, i): Pixel[] => {
    const sens = i === 0 ? -1 : 1
    const ox = x + sens * 0.5 + 0.55 * onde(t + i * 240, 1900) + a.rx * 0.5
    const oy = 11.1 + 0.9 * onde(t + i * 310, 1300) + a.ry * 0.4
    const haut = 7.9
    const spires = [0, 1, 2].map((k): Pixel => [x + ((ox - x) * (k + 0.5)) / 3 - 0.85, haut + ((oy - 1 - haut) * (k + 0.3)) / 3, 1.7, 0.45, k % 2 === 0 ? '#f4f6fa' : '#aab5c6'])

    return [[x - 1.2, 6.4, 2.4, 1.7, '#4a2c17'], ...spires, [ox - 1.5, oy - 1.05, 3, 2.1, BLANC], [ox - 1.05, oy - 1.5, 2.1, 3, BLANC], [ox - 0.55 + a.rx * 0.4, oy - 0.5 + a.ry * 0.3, 1.1, 1.1, NOIR]]
  })

export const YEUX: Record<string, Cosmetique> = {
  rondes: { nom: 'Lunettes', devant: pose([...cadre(5, 6.5, 4, 3.7, MONTURE, 0.5), ...cadre(11, 6.5, 4, 3.7, MONTURE, 0.5), [9, 7.8, 2, 0.5, MONTURE]]) },
  soleil: { nom: 'Lunettes noires', devant: pose(SOLEIL) },
  pixels: { nom: 'Trop classe', devant: pose(PIXELS) },
  coeurs: { nom: 'Cœurs', devant: pose(COEURS) },
  etoiles: { nom: 'Étoiles', devant: pose(ETOILES) },
  monocle: {
    nom: 'Monocle',
    devant: (t, a) => {
      const bal = 0.25 * onde(t, 1900)

      return [...suivre([...cadre(10.9, 6.2, 4.2, 4.2, '#e0a92e', 0.6), [11.5, 6.8, 3, 3, voile('#bfe6ff', 0.3)]], a), [15.2 + a.rx * 0.4, 9.6 + a.ry * 0.5, 0.4, 1.3, '#e0a92e'], [15 + bal * 0.5, 10.8, 0.4, 1, '#e0a92e'], [14.7 + bal, 11.7, 0.4, 1, '#e0a92e']]
    },
  },
  cache: { nom: 'Cache-œil', devant: (_, a) => [[4, 6.1, 12, 0.6, '#24202e'], ...suivre([[11.1, 6.5, 3.8, 2.5, '#24202e'], [11.6, 8.9, 2.8, 1, '#24202e'], [11.7, 7, 0.9, 0.5, '#4f4a60']], a)] },
  troisd: { nom: '3D', devant: pose(TROIS_D) },
  masque: { nom: 'Masque', devant: (t, a) => [...decaler(MASQUE, 0, a.ry * 0.7), [15.9, 6.6 + 0.2 * onde(t, 1500), 1.7, 0.9, LOUP], [17.3, 6.8 + 0.5 * onde(t - 200, 1500), 1.5, 0.8, '#2347a8'], [15.9, 7.9 - 0.2 * onde(t, 1500), 1.5, 0.8, '#2347a8']] },
  ski: { nom: 'Ski', devant: pose(SKI) },
  plongee: {
    nom: 'Plongée',
    devant: (t, a) => {
      const p = (t % 2600) / 2600
      const c = 0.6 + 0.5 * p

      return [...suivre(PLONGEE, a), ...TUBA, [16.4 + 0.4 * onde(t, 1500), 1.4 - 3 * p, c, c, voile('#9fe0ff', 4 * p * (1 - p))]]
    },
  },
  cils: { nom: 'Grands cils', devant: cils },
  nez: { nom: 'Nez rouge', devant: (_, a) => decaler([[8.9, 9.6, 2.2, 1.6, '#e5303a'], [9.2, 9.3, 1.6, 2.2, '#e5303a'], [9.3, 9.7, 0.6, 0.5, '#ffb3b6']], a.rx * 0.6, a.ry * 0.5) },
  ressorts: { nom: 'Yeux à ressorts', devant: ressorts },
}
