import type { Pixel } from '../bot'
import { art, BLANC, bond, type Cosmetique, doux, fixe, NOIR, onde, voile } from './dessin'

// Peint sur le corps : jamais hors de x 4 à 16 et y 5 à 13. Les yeux, en x 7 et 13, y 7 à 9,6, restent sur une peau unie.
const clair = (alpha: number) => voile(BLANC, alpha)

const POIS = ([[5.4, 6, 1.2], [10, 6.2, 1.3], [14.7, 6.1, 1.2], [5.2, 10.4, 1.3], [7.9, 11.6, 1.3], [10.2, 9.6, 1.1], [12.6, 11.7, 1.3], [14.8, 10.2, 1.2]] as const).map(([x, y, c]): Pixel => [x - c / 2, y - c / 2, c, c, clair(0.42)])
const MARINIERE: readonly Pixel[] = [[4, 10, 12, 3, '#f4f6fa'], ...[10.5, 11.5, 12.5].map((y): Pixel => [4, y, 12, 0.45, '#2b4a8a'])]
const SMOKING: readonly Pixel[] = [
  ...art(4, 10, 0.75, { N: '#3b3853', n: '#57527a', W: '#f4f6fa' }, ['NNNNnWWWWWWnNNNN', 'NNNNNnWWWWnNNNNN', 'NNNNNNnWWnNNNNNN', 'NNNNNNNnnNNNNNNN']),
  [9.75, 10.5, 0.5, 0.45, NOIR],
  [9.75, 11.3, 0.5, 0.45, NOIR],
  [5.4, 11, 1, 0.5, '#e5484d'],
]
const VACHE: readonly Pixel[] = [
  [4, 5, 3.6, 1.7, '#3d2f2e'],
  [4, 6.6, 1.5, 1.3, '#3d2f2e'],
  [13, 5, 1.6, 1.1, '#3d2f2e'],
  [14.6, 9.8, 1.4, 2.4, '#3d2f2e'],
  [4, 11.4, 2, 1.6, '#3d2f2e'],
  [7.4, 10.4, 5.2, 2.2, '#ffb3c0'],
  [8.3, 11.1, 0.8, 0.8, '#a8566b'],
  [10.9, 11.1, 0.8, 0.8, '#a8566b'],
]
const TIGRE: readonly Pixel[] = ([[4, 6.2, 1.7], [4, 8.2, 1.4], [4, 10.2, 2.2], [4, 11.9, 1.7], [14.3, 6.2, 1.7], [14.6, 8.2, 1.4], [13.8, 10.2, 2.2], [14.3, 11.9, 1.7]] as const)
  .map(([x, y, l]): Pixel => [x, y, l, 0.75, voile(NOIR, 0.72)])
  .concat([[7.7, 5, 0.8, 1.5, voile(NOIR, 0.72)], [9.6, 5, 0.8, 2, voile(NOIR, 0.72)], [11.5, 5, 0.8, 1.5, voile(NOIR, 0.72)]])
const SQUELETTE: readonly Pixel[] = [[9.6, 9.8, 0.8, 3.1, '#f4f6fa'], [6.8, 10.1, 6.4, 0.6, '#f4f6fa'], [7.2, 11.2, 5.6, 0.6, '#f4f6fa'], [7.9, 12.2, 4.2, 0.6, '#f4f6fa']]
const PISTES: readonly Pixel[] = [
  [4, 11.7, 3.6, 0.45, '#7de0a0'],
  [7.2, 10.4, 0.45, 1.75, '#7de0a0'],
  [7.2, 10.4, 5.7, 0.45, '#7de0a0'],
  [12.5, 10.4, 0.45, 1.75, '#7de0a0'],
  [12.5, 11.7, 3.5, 0.45, '#7de0a0'],
  [8.6, 11.5, 2.8, 1.2, '#26423a'],
  [9.8, 5, 0.45, 2.4, '#7de0a0'],
  [9.5, 7.2, 1.05, 1.05, '#7de0a0'],
]

/** Une impulsion file le long des pistes. */
const courant = (t: number): Pixel[] => {
  const p = (t % 2400) / 2400
  const x = 4 + 11.2 * p
  // Il change de piste sans sauter.
  const y = 11.6 - 1.3 * doux(x, 6.4, 7.2) + 1.3 * doux(x, 12.5, 13.3)

  return [[x, y, 0.8, 0.65, voile('#eafff2', 4 * p * (1 - p))], [9.1, 11.8, 0.6, 0.6, voile('#ff5f5f', 0.35 + 0.65 * bond(t, 1400))], [10.3, 11.8, 0.6, 0.6, voile('#ffd84d', 0.35 + 0.65 * bond(t + 500, 1100))]]
}

export const MOTIF: Record<string, Cosmetique> = {
  rayures: { nom: 'Rayures', devant: fixe([5.6, 8, 10.4, 12.8].map((x): Pixel => [x, 5, 1.1, 8, 'rgba(255,255,255,0.28)'])) },
  pois: { nom: 'Pois', devant: fixe(POIS) },
  etoiles: {
    nom: 'Constellation',
    devant: t => ([[5.3, 6.1], [9.9, 5.9], [14.6, 6.3], [5.5, 11.2], [8.4, 10.3], [11.3, 11.7], [14.4, 10.6]] as const).map(([x, y], i): Pixel => {
        const c = i % 2 === 0 ? 0.95 : 0.65

        return [x - c / 2, y - c / 2, c, c, voile('#fff6c8', 0.55 + 0.4 * onde(t + i * 700, 3100))]
      }),
  },
  coeur: {
    nom: 'Grand cœur',
    devant: t => {
      // Il bat, puis se repose.
      const c = 0.62 + 0.06 * bond(Math.min(t % 1900, 1000), 1000)

      return art(10 - 3.5 * c, 11.5 - 2.5 * c, c, { R: '#ff3f6e', w: '#ffc2d0' }, ['.RR.RR.', 'RwRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..'])
    },
  },
  mariniere: { nom: 'Marinière', devant: fixe(MARINIERE) },
  smoking: { nom: 'Smoking', devant: fixe(SMOKING) },
  vache: { nom: 'Vache', devant: fixe(VACHE) },
  tigre: { nom: 'Tigre', devant: fixe(TIGRE) },
  ventre: { nom: 'Ventre clair', devant: fixe([[6.4, 10.2, 7.2, 2.8, clair(0.5)], [7.2, 9.6, 5.6, 0.6, clair(0.5)]]) },
  joues: { nom: 'Joues roses', devant: fixe([[4.6, 9.9, 1.9, 1.1, voile('#ff5f8f', 0.6)], [13.5, 9.9, 1.9, 1.1, voile('#ff5f8f', 0.6)], [8.9, 9, 0.45, 0.45, voile('#7a3a1e', 0.5)], [10.6, 9, 0.45, 0.45, voile('#7a3a1e', 0.5)], [9.75, 9.8, 0.45, 0.45, voile('#7a3a1e', 0.5)]]) },
  circuit: { nom: 'Robot', devant: t => [...PISTES, ...courant(t)] },
  squelette: { nom: 'Squelette', devant: fixe(SQUELETTE) },
}
