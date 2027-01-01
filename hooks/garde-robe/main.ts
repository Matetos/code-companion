import type { Allure, Pixel } from '../bot'
import { art, BLANC, bond, borner, type Cosmetique, decaler, type Dessin, lueur, onde, voile } from './dessin'

// Dans sa main gauche, l'autre servant à ses objets. Au repos, elle est en x 2 à 4, y 8,6 à 10,7, et passe devant ce
// qu'elle tient. Quand il tape au clavier, il garde l'objet contre lui : il ne le secoue pas à chaque touche.
const tenir = (dessin: readonly Pixel[], a: Allure) => decaler(dessin, 0, -borner(a.gauche, -0.8, 3))
const tenu =
  (dessin: (t: number) => readonly Pixel[]): Dessin =>
  (t, a) =>
    tenir(dessin(t), a)

const C = 0.75

const BAGUETTE = art(-0.6, 2.8, C, { J: '#ffd84d', w: '#fff6d0', B: '#8f6fd8', b: BLANC }, ['..J....', '.JwJ...', 'JJJJJ..', '.JJJ...', '.J.JB..', '....B..', '....B..', '.....B.', '.....B.', '.....B.', '.....b.'])
const PAIN: readonly Pixel[] = [[2, 2.6, 1.5, 0.8, '#d99a4e'], [1.6, 3.2, 2.4, 7.4, '#d99a4e'], [2, 10.5, 1.5, 0.7, '#b87632'], [3.4, 3.4, 0.6, 7.1, '#b87632'], ...[3.9, 5.8, 7.7].flatMap((y): Pixel[] => [[1.6, y + 0.5, 0.9, 0.7, '#f7d99c'], [2.4, y, 1, 0.7, '#f7d99c']])]
const SUCETTE = [[2.75, 5.4, 0.55, 6, '#f4f6fa'] as Pixel, ...art(0.9, 1.6, C, { R: '#ff5f8f', w: '#ffe3ec' }, ['.RRRR.', 'RwwwwR', 'RwRRwR', 'RwRwwR', 'RwRRRR', '.wwww.'])]
const BOUQUET: readonly Pixel[] = [
  [1.3, 5, 3.4, 2.6, '#4fc06a'],
  ...([[0.3, 4, '#ff6fa3'], [1.9, 2.9, '#b07cff'], [3.9, 3.4, '#ffd84d'], [2.6, 5.1, '#ff8fb8']] as const).flatMap(([x, y, c]): Pixel[] => [[x, y, 1.9, 1.9, c], [x + 0.6, y + 0.6, 0.7, 0.7, '#fff3c4']]),
  [1.5, 7.4, 3.2, 0.8, '#f4e3c8'],
  [2.1, 8.1, 2, 2.3, '#f4e3c8'],
  [2.9, 8.1, 0.6, 2.3, '#dcc39c'],
]
const EPEE = art(1.2, 0.8, C, { A: '#dfe6f0', a: '#aab5c6', J: '#ffc93c', B: '#7a4a2a' }, ['..A..', '.AAa.', '.AAa.', '.AAa.', '.AAa.', '.AAa.', '.AAa.', '.AAa.', 'JJJJJ', '..B..', '..B..', '..B..', '..J..'])
const TRIDENT = art(0.9, 0.6, C, { J: '#ffc93c', j: '#d99a1e' }, ['J..J..J', 'J..J..J', 'J..J..J', 'JJJJJJJ', ...Array.from({ length: 13 }, () => '...j...')]).map(([x, y, l, h, c]): Pixel => [x - 0.4, y, l, h, c])
const MANCHE: Pixel = [2.75, 3, 0.55, 8.4, '#8a5a3c']

const etincelles = (t: number): Pixel[] =>
  [0, 1, 2].map((i): Pixel => {
    const p = ((t + i * 560) % 1680) / 1680
    const c = 0.75 * Math.sin(p * Math.PI)

    return [1.2 + 2.6 * Math.cos(i * 2.1 + 0.6) - c / 2, 4.2 + 2.2 * Math.sin(i * 2.1 + 0.6) - 1.4 * p - c / 2, c, c, i === 1 ? '#ffc2ea' : '#fff6d0']
  })

/** Le drapeau ondule : ses bandes suivent la même vague, avec un peu de retard. */
const drapeau = (t: number): Pixel[] => [
  [2.7, -0.4, 0.6, 12.4, '#8a5a3c'],
  [2.5, -1, 1, 0.8, '#ffc93c'],
  ...[0, 1, 2, 3].map((i): Pixel => [1.8 - i * 0.9, 0.2 + 0.16 * (i + 1) * onde(t - i * 190, 1300), 0.95, 3.5, i % 2 === 0 ? '#ff7a3c' : '#ffc93c']),
]

const torche = (t: number): Pixel[] => {
  const h = 2.5 + 0.6 * onde(t, 1300)

  return [
    ...lueur(3, 4, 2.6 + 0.2 * onde(t, 1300), '#ff9a2e', 0.1),
    [1.9, 5.2 - h * 0.7, 2.2, h * 0.7, '#f2542d'],
    [2.3, 5.2 - h, 1.3, h, '#ff9a2e'],
    [2.6, 5.2 - h * 0.5, 0.8, h * 0.5, '#ffe680'],
    [2, 5, 2, 1.1, '#5b4636'],
    [2.5, 6, 1, 5.6, '#8a5a3c'],
  ]
}

/** La lanterne pend de sa main, et se balance. */
const lanterne = (t: number): Pixel[] => {
  const b = 0.35 * onde(t, 2200)

  return [
    ...lueur(2.85 + b, 12.9, 2.9 + 0.2 * onde(t, 1800), '#ffd84d', 0.13),
    [2.6 + b * 0.4, 9.8, 0.5, 1.6, '#4b5462'],
    [1.4 + b, 11.2, 2.9, 0.6, '#4b5462'],
    [1.6 + b, 11.8, 2.5, 2.2, '#ffe680'],
    [2.5 + b, 12.1, 0.7, 1.6, '#ff9a2e'],
    [1.4 + b, 11.8, 0.4, 2.2, '#4b5462'],
    [3.9 + b, 11.8, 0.4, 2.2, '#4b5462'],
    [1.4 + b, 14, 2.9, 0.6, '#4b5462'],
  ]
}

const PARAPLUIE: readonly Pixel[] = [
  [2.7, 1.4, 0.55, 10, '#8a5a3c'],
  [2.6, -1.4, 0.75, 0.9, '#8a5a3c'],
  ...art(-0.9, -0.8, C, { B: '#2f8fe8', b: '#1f6bb8', w: '#eaf4ff' }, ['...BwBwB..', '.BBBwBwBBB', 'BBBwwBwwBB', 'BB.ww.ww.B']),
]

/** Le moulin à vent : quatre ailes qui tournent sur elles-mêmes. */
const moulin = (t: number): Pixel[] => [
  MANCHE,
  ...(['#ff5f5f', '#ffd84d', '#4aa8ff', '#35c46a'] as const).flatMap((c, i): Pixel[] => {
    const angle = (t / 2200 + i / 4) * 2 * Math.PI
    const [x, y] = [Math.cos(angle), Math.sin(angle)]

    return [[3 + 0.95 * x - 0.7, 3 + 0.95 * y - 0.7, 1.4, 1.4, c], [3 + 1.9 * x - 0.5, 3 + 1.9 * y - 0.5, 1, 1, c]]
  }),
  [2.6, 2.6, 0.8, 0.8, '#fff6d0'],
]

export const MAIN: Record<string, Cosmetique> = {
  baguette: { nom: 'Baguette', devant: tenu(t => [...BAGUETTE, ...etincelles(t)]) },
  pain: { nom: 'Pas magique', devant: tenu(() => PAIN) },
  drapeau: { nom: 'Drapeau', devant: tenu(drapeau) },
  sucette: { nom: 'Sucette', devant: tenu(() => SUCETTE) },
  bouquet: { nom: 'Bouquet', devant: tenu(() => BOUQUET) },
  epee: { nom: 'Épée', devant: tenu(t => [...EPEE, [2.1, 1.4 + 5 * bond(t, 3600), 0.5, 0.9, voile(BLANC, bond(t, 1800) ** 2)]]) },
  torche: { nom: 'Torche', devant: tenu(torche) },
  lanterne: { nom: 'Lanterne', devant: tenu(lanterne) },
  trident: { nom: 'Trident', devant: tenu(() => TRIDENT) },
  parapluie: { nom: 'Parapluie', devant: tenu(() => PARAPLUIE) },
  moulin: { nom: 'Moulin à vent', devant: tenu(moulin) },
}
