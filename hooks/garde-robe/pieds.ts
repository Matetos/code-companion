import type { Allure, Pixel } from '../bot'
import { BLANC, bond, type Cosmetique, type Dessin, onde, voile } from './dessin'

/** Le bord gauche de chaque patte, large de 1,3. Elles touchent le sol en y 16, sauf quand il en lève une. */
const PATTES = [4.9, 7.1, 11.6, 13.8] as const

/** La même chaussure à chaque patte : x compte depuis la patte, y depuis le sol, vers le haut en négatif. */
const chausser = (a: Allure, paire: (patte: number) => readonly Pixel[]): Pixel[] => PATTES.flatMap((x, i) => paire(i).map(([px, py, l, h, c]): Pixel => [x + px, 16 - (a.pattes[i] ?? 0) + py, l, h, c]))
const chausses =
  (paire: readonly Pixel[]): Dessin =>
  (_, a) =>
    chausser(a, () => paire)

const DEPAREILLEES = [['#ff6fa3', '#ffe3ec'], ['#35c46a', '#ffd84d'], ['#4aa8ff', '#f4f6fa'], ['#ff8c4a', '#8a55d6']] as const

export const PIEDS: Record<string, Cosmetique> = {
  baskets: { nom: 'Baskets', devant: chausses([[-0.25, -1.7, 1.8, 1.2, '#e5484d'], [-0.25, -0.55, 2.1, 0.55, BLANC], [0.2, -1.4, 0.9, 0.35, BLANC]]) },
  bottes: { nom: 'Bottes de pluie', devant: chausses([[-0.25, -2.7, 1.85, 2.7, '#ffc93c'], [-0.25, -2.7, 1.85, 0.5, '#e09a1e'], [-0.3, -0.35, 2.15, 0.35, '#b97a12']]) },
  chaussettes: {
    nom: 'Dépareillées',
    devant: (_, a) =>
      chausser(a, i => {
        const [c, d] = DEPAREILLEES[i] ?? DEPAREILLEES[0]

        return [[-0.15, -2.6, 1.6, 2.6, c], [-0.15, -2, 1.6, 0.5, d], [-0.15, -0.95, 1.6, 0.5, d]]
      }),
  },
  roulettes: { nom: 'Roulettes', devant: chausses([[-0.25, -2.1, 1.9, 1.5, '#4fd0c0'], [-0.3, -0.7, 0.8, 0.7, '#ff6fa3'], [0.95, -0.7, 0.8, 0.7, '#ff6fa3']]) },
  glace: { nom: 'Patins à glace', devant: chausses([[-0.2, -2.3, 1.7, 1.5, '#f4f6fa'], [0.3, -0.85, 0.7, 0.5, '#8b97a8'], [-0.4, -0.4, 2.15, 0.4, '#8fb4dc']]) },
  palmes: {
    nom: 'Palmes',
    devant: (_, a) =>
      chausser(a, i => {
        // Les deux de gauche pointent à gauche, les deux de droite à droite.
        const x = i < 2 ? -1.15 : 0
        const c = i % 2 === 0 ? '#2fb8d8' : '#1f8fb8'

        return [[-0.15, -1.5, 1.6, 1, c], [x, -0.75, 2.45, 0.75, c], [i < 2 ? -1.15 : 2.1, -0.75, 0.35, 0.75, '#bff0ff']]
      }),
  },
  lapins: {
    nom: 'Pantoufles',
    devant: (t, a) =>
      chausser(a, i => {
        const o = 0.25 * bond(t + i * 400, 1900)

        return [[-0.3, -1.2, 2.05, 1.2, '#ffd3e2'], [-0.2, -2.2 - o, 0.6, 1.1 + o, '#ffd3e2'], [0.75, -2.2 - o, 0.6, 1.1 + o, '#ffd3e2'], ...(i % 3 === 0 ? [[0.5, -0.8, 0.45, 0.45, '#ff6fa3'] as Pixel] : [])]
      }),
  },
  ressorts: {
    nom: 'Ressorts',
    devant: (t, a) => {
      const e = 0.78 + 0.12 * onde(t, 1400)

      return chausser(a, () => [...[0, 1].map((k): Pixel => [k === 0 ? -0.05 : -0.35, -0.35 - (k + 1) * e, 1.75, 0.42, k === 0 ? '#9aa6b8' : '#cfd6e4']), [-0.35, -0.4, 2, 0.4, '#e5484d']])
    },
  },
  talons: { nom: 'Talons hauts', devant: chausses([[-0.25, -1.9, 1.3, 0.9, '#e0234e'], [0.5, -1.2, 1.3, 1.2, '#e0234e'], [-0.25, -1, 0.4, 1, '#a3143a']]) },
  nuages: {
    nom: 'Petits nuages',
    devant: (t, a) =>
      chausser(a, i => {
        const g = 0.18 * onde(t + i * 350, 1800)

        return [[-0.45 - g, -0.9, 2.2 + 2 * g, 0.9, '#f4f7fd'], [-0.05, -1.35 - g, 1.2, 0.8, '#f4f7fd'], [-0.2 - g, -0.25, 1.8 + 2 * g, 0.25, voile('#9fb4d6', 0.9)]]
      }),
  },
}
