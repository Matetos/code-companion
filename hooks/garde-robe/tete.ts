import type { Pixel } from '../bot'
import { art, BLANC, bond, borner, type Cosmetique, decaler, doux, fixe, NOIR, onde, voile } from './dessin'

// Le voyant passe toujours : rien entre x 8 et 12 au-dessus de y 3,2, sauf au-dessus de lui, plus haut que y 1.
// Un chapeau haut se pose donc de côté, ou s'ouvre au milieu pour laisser passer l'antenne.
const C = 0.8

const CHEF = art(3.2, 1.6, C, { W: BLANC, g: '#d5dbe6', b: '#eef1f6' }, [
  '.WWWW.......WWWW.',
  'WWWWWW.....WWWWWW',
  'WWWWWWWWWWWWWWWWW',
  '..bbgbbbgbbbgbb..',
  '..bbgbbbgbbbgbb..',
])
const POMPIER = art(3.2, 2.4, C, { R: '#d8323c', r: '#a81f2b', J: '#ffc93c', o: '#e09a1e' }, [
  '...RRR.....RRR...',
  '..RRRRRJJJRRRRR..',
  '..RRRRJJoJJRRRR..',
  'rrrrrrrJJJrrrrrrr',
])
const COWBOY = art(1.6, 1.6, C, { B: '#a8703c', b: '#8a5729', N: '#4a2c17', J: '#ffc93c' }, [
  '.....BBB.....BBB.....',
  '.....BBB.....BBB.....',
  'b....BBBBBBBBBBB....b',
  'bb...NNNNNJNNNNN...bb',
  '.bBBBBBBBBBBBBBBBBBb.',
])
const PIRATE = art(2.4, 1.6, C, { N: '#433d58', J: '#ffc93c', W: '#f4f1ea', k: NOIR }, [
  'JJ...............JJ',
  '.NNN...........NNN.',
  '.NNNNNNWWWWWNNNNNN.',
  '..NNNNNWkWkWNNNNN..',
  '..JJJJJJWWWJJJJJJ..',
])
const VIKING = art(1.6, 0.8, C, { C: '#f3e6c8', G: '#9aa6b8', g: '#6f7b8e', J: '#ffc93c' }, [
  'C...................C',
  'CC.................CC',
  'CCCC.GGG.....GGG.CCCC',
  '.CCCGGGGGGGGGGGGGCCC.',
  '...GGGGGGGGGGGGGGG...',
  '...ggJggggJggggJgg...',
])
const NOEL = art(3.2, 1.6, C, { R: '#d8323c', r: '#b0222e', W: '#f7f4ee' }, [
  '............RRR..',
  '...........RRRRR.',
  '..RRRRRRRRRRRRRRR',
  '..RRRRRRRRRRRRrRR',
  '.WWWWWWWWWWWWWWW.',
])
const GATEAU = art(4, 3.2, C, { P: '#ff9cc2', c: '#fff0d6', b: '#c98a54' }, [
  'PPPPPPPPPPPPPPP',
  'PcPPPcPPPPcPPcP',
  'bbbbbbbbbbbbbbb',
])
const DIABLE = [
  ...art(3.6, 1.6, C, { R: '#d8323c', r: '#9c1c2a' }, ['R...', 'RR..', '.RR.', '.RRR', '..rr']),
  ...art(13.2, 1.6, C, { R: '#d8323c', r: '#9c1c2a' }, ['...R', '..RR', '.RR.', 'RRR.', 'rr..']),
]
const SORCIERE = art(2.4, -1.6, C, { N: '#4b3a78', n: '#3a2c60', V: '#35c46a', J: '#ffc93c' }, [
  'NN.................',
  'NNN................',
  '..NNN..............',
  '..NNNN.............',
  '..NNNNN............',
  '.NNNNNN............',
  '.NNNNNNNNN.........',
  '.VVJJVVVVVVVVVVVV..',
  'nnnnnnnnnnnnnnnnnnn',
])
const CORNE: readonly Pixel[] = [[13.4, -1, 0.8, 2.4, '#ffe08a'], [13.4, 1, 1.6, 2, '#ffe08a'], [12.6, 3, 3.2, 1.6, '#ffe08a'], [13.4, 0.8, 1.6, 0.7, '#f0b73c'], [12.6, 2.9, 3.2, 0.7, '#f0b73c']]
/** Trois mèches qui tombent sur le côté, de la plus claire, devant, à la plus bleue, derrière. */
const CRINIERE: readonly Pixel[] = [
  [8.6, 3.3, 3.8, 1.6, '#6fcbf7'],
  [6.4, 4.5, 3, 1.6, '#6fcbf7'],
  [6.4, 3.3, 2.6, 1.6, '#b98cff'],
  [4.2, 4.5, 2.6, 3.2, '#b98cff'],
  [4.2, 3.3, 2.6, 1.6, '#ff8fb8'],
  [2.6, 4.5, 2.1, 4.4, '#ff8fb8'],
]
const CANARD = art(12.2, 0.4, 0.78, { Y: '#ffd84d', y: '#f0b92e', N: NOIR, O: '#ff8c2e' }, [
  '...YYY..',
  '...YNYOO',
  'Y..YYY..',
  'YYYYYYY.',
  'YYyyYYY.',
  '.YYYYY..',
])
const ECRITEAU: readonly Pixel[] = [
  [14.9, 1.4, 0.8, 3.8, '#8a5a3c'],
  ...art(12.3, -2.6, C, { B: '#c98a54', F: '#fff0d6', R: '#d8323c' }, [
    'BBBBBBB',
    'BFFRFFB',
    'BFFRFFB',
    'BRRRRRB',
    'BFRRRFB',
    'BBBRBBB',
  ]),
]
const NUAGE = art(12.4, -3, C, { N: '#dfe6f2', n: '#b5c0d3' }, ['..NNN..', '.NNNNN.', 'NNNNNNN', 'nnnnnnn'])
const OEUF: readonly Pixel[] = [
  ...art(3.2, 4, C, { W: BLANC, g: '#e3e7ee' }, ['..WWWWWWWWWWWWW..', '.WWWWWWWWWWWWWWW.', '..WWW....WWWW.W..', '..ggg....gggg....']),
  [12, 3.1, 2.8, 1.7, '#ffc02e'],
  [12.3, 2.8, 2.2, 0.5, '#ffc02e'],
  [12.4, 3.3, 0.8, 0.5, '#ffe9a0'],
]
const DIPLOME: readonly Pixel[] = [[5.2, 4.1, 9.6, 1.5, '#3b4378'], [3, 3.2, 14, 1, '#4f59a0'], [3, 3.2, 14, 0.35, '#7c86cc']]
const BERET = art(2.4, 3.2, C, { R: '#c8283c', r: '#9c1c2e' }, ['.RRRRRRRRRRRRR....', 'RRRRRRRRRRRRRRRR..', '..rrrrrrrrrrrrrrr.'])

/** Une crête de punk, plus haute près de l'antenne. */
const CRETE: readonly Pixel[] = ([[4.6, 3.2, '#8a55d6'], [5.9, 1.8, '#c94fd8'], [7.1, 0.7, '#ff5fa8'], [12, 0.7, '#ff5fa8'], [13.2, 1.8, '#c94fd8'], [14.4, 3.2, '#8a55d6']] as const).map(([x, y, c]): Pixel => [x, y, 0.95, 5.4 - y, c])

/** Des bougies de part et d'autre : l'antenne fait celle du milieu. */
const bougies = (t: number): Pixel[] =>
  [5, 6.8, 12.6, 14.4].flatMap((x, i): Pixel[] => {
    const h = 0.95 + 0.25 * onde(t + i * 310, 1100 + i * 170)

    return [[x, 1.9, 0.7, 1.4, i % 2 === 0 ? '#7fd4ff' : '#b5e48c'], [x + 0.05, 1.8 - h, 0.6, h, '#ffb43c']]
  })

/** Elle pousse, fleurit, puis rentre doucement dans son pot avant de recommencer. */
function plante(t: number): Pixel[] {
  const c = t % 46_000
  const pousse = doux(c, 800, 17_000) * (1 - doux(c, 41_000, 45_500))
  const fleur = doux(c, 16_000, 19_000) * (1 - doux(c, 39_500, 42_000))
  const haut = 0.5 + 3.9 * pousse
  const penche = 0.35 * onde(t, 3400) * pousse
  const pied = 3
  const feuille = (a: number, cote: number): Pixel => {
    const l = 1.5 * borner((haut - a) / 1.2, 0, 1)

    return [6.1 + penche * (a / 5) + (cote < 0 ? -l : 0.5), pied - a, l, 0.65, cote < 0 ? '#4fc06a' : '#3aa557']
  }
  const x = 6.35 + penche
  const y = pied - haut
  const p = 0.85 * fleur

  return [
    [6.1 + penche * 0.3, pied - haut * 0.55, 0.5, haut * 0.55 + 0.2, '#3aa557'],
    [6.1 + penche * 0.8, y, 0.5, haut * 0.5, '#4fc06a'],
    feuille(1, -1),
    feuille(1.9, 1),
    feuille(2.9, -1),
    ...(p > 0.05 ? ([[x - 1.5 * p, y - 0.5 * p, 3 * p, p, '#ff8fb8'], [x - 0.5 * p, y - 1.5 * p, p, 3 * p, '#ff8fb8'], [x - 0.5 * p, y - 0.5 * p, p, p, '#ffd84d']] as Pixel[]) : []),
    [4.7, 2.9, 3.2, 0.7, '#d07a4f'],
    [5, 3.5, 2.6, 1.7, '#b5623b'],
  ]
}

/** Trois gouttes tombent du nuage, l'une après l'autre. */
const pluie = (t: number): Pixel[] =>
  [0, 1, 2].map((i): Pixel => {
    const p = ((t + i * 430) % 1290) / 1290

    return [13.2 + i * 1.7, 0.4 + 4 * p * p, 0.45, 0.9, voile('#5fb8f5', Math.min(1, 5 * p, 5 * (1 - p)))]
  })

/** L'hélice tourne autour de l'antenne, juste sous le voyant. */
const helice = (t: number): Pixel[] => {
  const tour = Math.cos((t / 2400) * 2 * Math.PI)
  const l = 0.5 + 3.9 * Math.abs(tour)
  const [a, b] = tour > 0 ? ['#ff5f5f', '#ffd84d'] : ['#ffd84d', '#ff5f5f']

  return [[10 - l, 3.2, l, 0.6, a ?? ''], [10, 3.2, l, 0.6, b ?? '']]
}

/** Un petit mouvement d'une seconde, de temps en temps : une oreille qui remue, un canard qui sautille. */
const tressaille = (t: number, periode: number) => bond(Math.min(t % periode, 1000), 1000)

export const TETE: Record<string, Cosmetique> = {
  casquette: { nom: 'Casquette', devant: fixe([[4, 4, 12, 1.5, '#2f6fd6'], [5, 3.3, 10, 0.9, '#2f6fd6'], [15.6, 4.8, 4, 0.8, '#1f4fa0'], [8.6, 4, 2.8, 1, BLANC]]) },
  bonnet: { nom: 'Bonnet', devant: fixe([[4.6, 3.3, 10.8, 1.3, '#d9475a'], [3.7, 4.3, 12.6, 1.5, '#f4f1ea']]) },
  couronne: {
    nom: 'Couronne',
    devant: fixe([[5, 4, 10, 1.3, '#ffc93c'], ...[5, 7, 11.8, 13.8].map((x): Pixel => [x, 2.8, 1.2, 1.4, '#ffc93c']), [6.6, 4.3, 0.8, 0.7, '#e5484d'], [9.6, 4.3, 0.8, 0.7, '#19c8ff'], [12.6, 4.3, 0.8, 0.7, '#35c46a']]),
  },
  magicien: { nom: 'Haut-de-forme', devant: fixe([[2.9, 4.2, 6.6, 0.9, '#3a3352'], [3.9, 0.4, 4.1, 3.9, '#3a3352'], [4.3, 0.8, 0.6, 2.2, '#5d5380'], [3.9, 3, 4.1, 0.9, '#b07cff']]) },
  fete: { nom: 'Fête', devant: t => [[4, 4, 4.6, 1.1, '#e052d8'], [4.6, 2.9, 3.4, 1.1, '#ffc93c'], [5.2, 1.8, 2.2, 1.1, '#e052d8'], [5.8, 0.7, 1, 1.1, '#ffc93c'], [5.6 + 0.15 * onde(t, 1500), -0.2, 1.4, 1, '#19c8ff']] },
  fleur: { nom: 'Fleur', devant: fixe([[13.4, 2.8, 1.5, 1.5, '#ff8fb8'], [13.4, 5, 1.5, 1.5, '#ff8fb8'], [12.3, 3.9, 1.5, 1.5, '#ff8fb8'], [14.5, 3.9, 1.5, 1.5, '#ff8fb8'], [13.4, 3.9, 1.5, 1.5, '#ffd84d']]) },
  beret: { nom: 'Béret', devant: fixe(BERET) },
  chef: { nom: 'Toque', devant: fixe(CHEF) },
  pompier: { nom: 'Pompier', devant: fixe(POMPIER) },
  cowboy: { nom: 'Cow-boy', devant: fixe(COWBOY) },
  diplome: {
    nom: 'Diplômé',
    devant: t => {
      const bal = 0.3 * onde(t, 1700)

      return [...DIPLOME, [15.4, 3.5, 0.45, 1.5, '#ffc93c'], [15.3 + bal * 0.6, 4.9, 0.45, 1.2, '#ffc93c'], [15 + bal, 5.9, 1, 1.3, '#f0b92e']]
    },
  },
  pirate: { nom: 'Pirate', devant: fixe(PIRATE) },
  viking: { nom: 'Viking', devant: fixe(VIKING) },
  sorciere: { nom: 'Sorcière', devant: fixe(SORCIERE) },
  licorne: {
    nom: 'Licorne',
    devant: t => [...CRINIERE, ...['#ff8fb8', '#b98cff'].map((c, i): Pixel => [2.5 + i * 0.9 - 0.3 * onde(t + i * 260, 1700), 8.9 - i * 0.9, 1.1, 2 - i * 0.5, c]), ...CORNE],
  },
  aureole: {
    nom: 'Auréole',
    devant: t => {
      const y = 0.18 * onde(t, 2600)

      return [[5.6, -0.9 + y, 8.8, 1.7, voile('#ffe680', 0.22)], [6.6, -0.8 + y, 6.8, 0.45, '#f0c54a'], [5.9, -0.45 + y, 0.9, 0.75, '#ffe07a'], [13.2, -0.45 + y, 0.9, 0.75, '#ffe07a'], [6.6, 0.15 + y, 6.8, 0.55, '#fff0a8']]
    },
  },
  diable: { nom: 'Cornes', devant: fixe(DIABLE) },
  noel: {
    nom: 'Père Noël',
    devant: t => {
      const bal = 0.25 * onde(t, 1500)

      return [...NOEL, [15.4 + bal, 4.6, 1.5, 1.2, '#b0222e'], [15.1 + bal, 5.6, 1.9, 1.9, '#f7f4ee']]
    },
  },
  gateau: { nom: 'Gâteau', devant: t => [...bougies(t), ...GATEAU] },
  chat: {
    nom: 'Chat',
    devant: t => {
      const y = 0.5 * tressaille(t, 5200)
      const teintes = { N: '#6d6383', P: '#ff9fb6' }

      return [...art(4, 2.4 + y, C, teintes, ['N...', 'NNN.', 'NPPN', 'NPPN']), ...art(12.8, 2.4, C, teintes, ['...N', '.NNN', 'NPPN', 'NPPN'])]
    },
  },
  lapin: {
    nom: 'Lapin',
    devant: t => {
      const x = 0.4 * tressaille(t, 4700)

      return [
        [4.7 - x, -2.4, 0.5, 4, '#cfc6d6'],
        [5 - x, -2.4, 2.4, 4, '#f4f1ea'],
        [5.2, 1.2, 2.2, 4.1, '#f4f1ea'],
        [5.7 - x, -1.6, 1, 3.2, '#ffb3c6'],
        [5.8, 1.2, 1, 3, '#ffb3c6'],
        // Celle de droite retombe.
        [12.6, -0.6, 2.3, 5.9, '#f4f1ea'],
        [14.6, 0.5, 0.5, 4.8, '#cfc6d6'],
        [13.3, 0.4, 0.9, 4, '#ffb3c6'],
        [13.8, -1.4, 3.2, 1.9, '#f4f1ea'],
        [15.4, -0.9, 2, 3.1 + 0.5 * x, '#dcd4e2'],
      ]
    },
  },
  canard: { nom: 'Canard', devant: t => decaler(CANARD, 0.2 * onde(t, 2600), -0.7 * tressaille(t, 3900)) },
  helice: { nom: 'Hélice', devant: t => [[4.6, 4.2, 2.8, 1.4, '#ff5f5f'], [7.4, 4.2, 2.6, 1.4, '#ffd84d'], [10, 4.2, 2.6, 1.4, '#4aa8ff'], [12.6, 4.2, 2.8, 1.4, '#35c46a'], [5.8, 3.6, 8.4, 0.7, '#3a3f52'], ...helice(t)] },
  plante: { nom: 'Plante', instant: 24_000, devant: plante },
  ecriteau: { nom: 'Écriteau', devant: t => decaler(ECRITEAU, 0, 0.12 * onde(t, 1900)) },
  nuage: { nom: 'Nuage', devant: t => [...pluie(t), ...decaler(NUAGE, 0.35 * onde(t, 4200), 0)] },
  oeuf: { nom: 'Œuf au plat', devant: fixe(OEUF) },
  punk: { nom: 'Crête', devant: t => CRETE.map(([x, y, l, h, c], i): Pixel => [x + 0.12 * onde(t + i * 200, 1500), y, l, h, c]) },
}
