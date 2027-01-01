// Au travail, pour tout le monde : écrire et lancer des commandes.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { ACIER, anneau, arc, BLANC, BOIS, bond, borner, bouffees, CIEL, dessin, etoile, FONTE, gerbe, GRIS, main, monte, NOIR, onde, OR, ORANGE, pendant, pioche, placer, rond, ROUGE, surLui, trait, VERT, VIF, voile } from './outils'

/** Une statue de lui, qui sort peu à peu de son bloc. */
const PIERRE = { '#': '#c4cad4', o: '#4b5462', '+': '#a9b1be' }
const STATUES = [
  dessin(['.......', '+######', '+######', '+######', '+######', '+######', '+######', '+######'], PIERRE),
  dessin(['.......', '..####.', '.######', '+######', '+######', '+######', '.######', '+######'], PIERRE),
  dessin(['...#...', '..###..', '.#####.', '.#####.', '#######', '.#####.', '.#####.', '.#####.'], PIERRE),
  dessin(['...#...', '...#...', '.#####.', '.#o#o#.', '#######', '.#####.', '.#.#.#.', '.#.#.#.'], PIERRE),
] as const

const FUSEE = dessin(['..r..', '.www.', '.wbw.', '.www.', 'rwwwr', 'r.g.r'], { r: ROUGE, w: BLANC, b: '#19c8ff', g: ACIER })
const BOUQUET = dessin(['r.y.r', '.ryr.', 'yrgry', '..g..', '..g..'], { r: '#ff8fb8', y: OR, g: VERT })
const GANT = dessin(['.rrrr', 'rrrrr', 'rrrrr', '.rrrr'], { r: ROUGE })

/** La page de la machine à écrire : quatre lignes, le chariot qui file et qui revient. */
const ligne = (d: number) => ({ n: Math.floor((d % 6000) / 1500), c: d % 1500, retour: monte(d % 1500, 1200, 1480) })
const chariot = (d: number) => 1.9 - 3.8 * borner(ligne(d).c / 1200, 0, 1) + 3.8 * ligne(d).retour

/** Le rouleau descend le panneau en montant et descendant, puis remonte chercher une autre couleur. */
const peint = (d: number) => borner((12.9 * (d % 7000)) / 5500, 0, 12.9)
const rouleau = (t: number, d: number) => (0.6 + borner(peint(d) - 0.6 + 0.9 * onde(t, 760), 0, 11.8)) * (1 - monte(d % 7000, 5700, 6900)) + 0.6 * monte(d % 7000, 5700, 6900)

const MUR_MS = 14_000
const brique = (i: number) => {
  const rang = Math.floor(i / 5)

  return { x: 1.1 + (i % 5) * 3.3 + (rang % 2) * 1.2, y: 14.6 - rang * 1.45 }
}

/** Il pédale, s'essouffle, et repart. */
const pedale = (d: number) => {
  const c = d % 9000

  return { angle: (d - 1150 * monte(c, 5600, 7600) - 1150 * Math.floor(d / 9000)) / 150, fatigue: pendant(c, 5700, 7500, 500) }
}

const BOUTON_MS = 5600
export const TRAVAIL: readonly Variante[] = [
  {
    // À la machine à écrire : la page monte, et s'envole une fois finie.
    cle: 'ecrit-machine',
    pose: 'travail',
    geste: 'ecrit',
    boucleMs: 6000,
    allure: (t, d) => {
      const range = pendant(ligne(d).c, 1080, 1500, 200)

      return { dy: -1.5, rx: 0.45 * chariot(d), ry: 0.5, haut: 1 - 0.02 * bond(t, 440), gauche: -1.3 - 0.9 * bond(ligne(d).c, 500), droit: -1.3 - 0.9 * bond(ligne(d).c + 250, 500) * (1 - range) + 3.4 * range }
    },
    devant: (t, d) => {
      const { n, c } = ligne(d)
      const s = chariot(d)
      const page = 0.7 + 0.75 * n + 0.75 * ligne(d).retour
      const vol = (d % 6000) / 1100
      const feuille = d >= 6000 && vol < 1 ? [[9 + 13 * vol, 9 - 9 * arc(vol) + 2 * vol, 5 * (1 - 0.6 * vol), 3.4 * (1 - 0.6 * vol), '#fff8ea'] as Pixel] : []

      return [
        ...feuille,
        [6.4 + s, 12.3 - page, 7.2, page, '#fff8ea'],
        ...Array.from({ length: n }, (_, i): Pixel => [7.2 + s, 12.6 - page + i * 0.75, i === n - 1 ? 4 : 5.6, 0.3, ACIER]),
        [3.6 + s, 11.9, 12.8, 1, FONTE],
        [2.8 + s, 11.6, 0.9, 1.5, GRIS],
        [16.3 + s, 11.6, 0.9, 1.5, GRIS],
        [3.4, 12.8, 13.2, 3.2, '#2f8f86'],
        [4.4, 13.3, 11.2, 1.9, '#1f6660'],
        ...[0, 1, 2, 3, 4, 5].map((i): Pixel => [4.9 + i * 1.75, 13.55 + (Math.floor(t / 220) % 6 === (i * 5) % 6 ? 0.45 : 0), 1.2, 1, '#fff3d6']),
        ...(c > 1200 ? etoile(17.6, 10.4, 1.8 * pendant(c, 1200, 1500, 140), OR) : []),
      ]
    },
  },
  {
    // Au rouleau : une couleur après l'autre, du haut en bas.
    cle: 'ecrit-rouleau',
    pose: 'travail',
    geste: 'ecrit',
    boucleMs: 7000,
    allure: (t, d) => ({ dx: 0.3 + 0.4 * onde(t, 1520), rx: 1.2, ry: borner((rouleau(t, d) - 7) * 0.18, -0.9, 1), droit: 7.6 - rouleau(t, d) * 0.85, gauche: -0.6, haut: 1.04 - 0.008 * rouleau(t, d) }),
    devant: (t, d, a) => {
      const y = rouleau(t, d)
      const bas = peint(d) + 1.1 * borner((d % 7000) / 300, 0, 1)
      const neuve = pioche(VIF, d / 7000, OR)
      const m = main(a, 'droit')

      return [
        [18.7, 0.2, 0.7, 15.8, BOIS],
        [24, 0.2, 0.7, 15.8, BOIS],
        [18.2, 0, 7, 14, d < 7000 ? '#efe9dc' : pioche(VIF, d / 7000 - 1, OR)],
        [18.2, 0, 7, bas, neuve],
        ...[19.6, 21.4, 23.5].map((x, i): Pixel => [x, bas - 0.1, 0.5, borner(14 - bas, 0, 0.5 + 0.5 * bond(d + i * 700, 2100)), neuve]),
        ...trait(m.x + 0.4, m.y, 18, y + 2.3, 0.6, FONTE),
        [17.7, y + 0.6, 0.6, 1.9, FONTE],
        [18.3, y, 6.6, 1.6, '#fff3d6'],
        [18.3, y + 0.9, 6.6, 0.7, neuve],
        ...surLui(a, [[5, 10.6, 0.9, 0.7, neuve]]),
      ]
    },
  },
  {
    // Le sculpteur : son propre portrait, qui s'en va en sautillant.
    cle: 'ecrit-statue',
    pose: 'travail',
    geste: 'ecrit',
    boucleMs: 15_000,
    allure: (t, d) => {
      const c = d % 15_000
      const tape = 1 - pendant(c, 11_200, 14_990, 480)

      return { rx: 1.2, ry: 0.3, droit: 0.4 + tape * (2.8 * bond(t, 560) - 0.6), gauche: 2 * (1 - tape), haut: 1 - 0.03 * tape * bond(t, 560), sourit: c > 11_400 && c < 14_600 }
    },
    devant: (t, d, a) => {
      const c = d % 15_000
      const m = main(a, 'droit')
      const etape = Math.min(3, Math.floor(c / 3700))
      const part = monte(c, 12_600, 14_600)
      const pousse = monte(c, 0, 700)
      const coup = (t % 560) / 560
      const x = 18.4 + 5 * part
      const taille = (1 - 0.75 * part) * pousse

      return [
        ...placer(STATUES[etape] ?? STATUES[0], x, 16 - 8 * 0.95 * taille - 2.4 * bond(c, 500) * pendant(c, 12_600, 14_600, 100), 0.95 * taille),
        ...(c < 11_100 ? [...trait(m.x, m.y + 0.6, m.x + 0.3, m.y - 2.4, 0.7, BOIS), [m.x - 1, m.y - 4, 3, 1.7, ACIER] as Pixel, ...gerbe(coup < 0.5 ? 0 : (coup - 0.5) * 2, 18.6, 11, 5, 4, ['#c4cad4', '#a9b1be'], 0.9)] : []),
      ]
    },
  },
  {
    // Le maçon : il s'emmure lui-même, et s'en aperçoit.
    cle: 'ecrit-mur',
    pose: 'travail',
    geste: 'ecrit',
    boucleMs: MUR_MS,
    allure: (t, d) => {
      const c = d % MUR_MS
      const guette = pendant(c, 9900, 12_000, 300)

      return guette > 0
        ? { dy: -4.4 * guette, yeux: 1 + 0.5 * guette, rx: 1.3 * onde(c - 9900, 1400) * guette, gauche: 1.4 * guette, droit: 1.4 * guette }
        : c < 9900
          ? { ry: 0.7 * monte(c, 0, 500), rx: 0.9 * onde(c, 1650), gauche: (2.2 * bond(c, 660) - 1) * monte(c, 0, 500), droit: (2.2 * bond(c + 330, 660) - 1) * monte(c, 0, 500), haut: 1 - 0.03 * bond(c, 660) }
          : { sourit: true, haut: 1 + 0.02 * onde(t, 900) }
    },
    devant: (_, d) => {
      const c = d % MUR_MS

      return Array.from({ length: 30 }, (_, i) => i).flatMap((i): Pixel[] => {
        const { x, y } = brique(i)
        const pose = (c - i * 320) / 260
        const chute = borner((c - 11_700 - (29 - i) * 32) / 620, 0, 1)
        const large = i % 10 === 9 ? 2 : 3.1

        return pose <= 0 || chute >= 1
          ? []
          : [[x + (x - 8) * 0.5 * chute, Math.min(14.8, y - 3 * (1 - Math.min(1, pose)) - 3 * arc(chute * 0.8) + (14.8 - y) * chute), large * (1 - chute), 1.3 * (1 - chute), (i * 7) % 3 === 0 ? '#b0452f' : '#c9573c']]
      })
    },
  },
  {
    // Il pédale pour faire tourner l'ordinateur ; quand il fatigue, l'écran baisse.
    cle: 'commande-velo',
    pose: 'travail',
    geste: 'commande',
    boucleMs: 9000,
    allure: (t, d) => {
      const { angle, fatigue } = pedale(d)
      const pied = 0.9 * Math.sin(angle)

      return { dy: -3.3 + 0.25 * Math.sin(angle * 2), dx: 0.3 * Math.sin(angle), rx: 1.1, ry: 0.5 * fatigue, yeux: 1 - 0.5 * fatigue, gauche: -1.2 * fatigue, droit: -1.2 * fatigue, haut: 1 - 0.05 * fatigue * bond(t, 640), pattes: [0.9 + pied, 0.9 + pied, 0.9 - pied, 0.9 - pied] }
    },
    derriere: () => [[9.3, 9, 1.4, 4, ACIER]],
    devant: (t, d, a) => {
      const { angle, fatigue } = pedale(d)
      const rayon = (k: number): Pixel[] => trait(10 - 2.5 * Math.cos(angle + k), 13 - 2.5 * Math.sin(angle + k), 10 + 2.5 * Math.cos(angle + k), 13 + 2.5 * Math.sin(angle + k), 0.75, GRIS)
      const vert = fatigue > 0.5 ? '#2f6b4a' : '#7de0a0'
      const courant = (angle * 90) % 560 < 280 ? 14.2 : 16

      return [
        ...rayon(0),
        ...rayon(Math.PI / 2),
        ...anneau(10, 12.9, 3, 0.85, ACIER),
        ...rond(9.2, 12.2, 1.6, ORANGE),
        [12.6, 15.5, 6.4, 0.4, '#4b5462'],
        ...(fatigue > 0.5 ? [] : [[courant, 15.3, 1, 0.8, OR] as Pixel]),
        [18.2, 8.6, 6.2, 5, '#d9d2c3'],
        [18.9, 9.3, 4.8, 3.6, fatigue > 0.5 ? '#121a18' : '#173028'],
        ...[0, 1, 2, 3].map((i): Pixel => [19.3 + i * 1.05, 12.5 - (1 - 0.8 * fatigue) * (1 + 1.6 * bond(t + i * 370, 900)), 0.75, (1 - 0.8 * fatigue) * (1 + 1.6 * bond(t + i * 370, 900)) + 0.1, vert]),
        [20, 13.6, 2.6, 1.2, '#b9b1a0'],
        [18.8, 14.8, 5, 1.2, '#d9d2c3'],
        ...(fatigue > 0.3 ? [0, 1].map((i): Pixel => [i === 0 ? 2.6 : 17, 3 + a.dy + 6 * (((t + i * 300) % 700) / 700), 0.7, 1.1, CIEL]) : []),
      ]
    },
  },
  {
    // Le soudeur : un masque, des éclairs, et il relève la visière pour voir ce que ça donne.
    cle: 'commande-soude',
    pose: 'travail',
    geste: 'commande',
    boucleMs: 7000,
    allure: (t, d) => {
      const regarde = pendant(d % 7000, 5000, 6800, 380)

      return { rx: 1, ry: 0.6, dx: 0.5 * (1 - regarde) + 0.15 * onde(t, 480) * (1 - regarde), droit: -1.5 - 0.3 * onde(t, 700) + 1.5 * regarde, gauche: 3.4 * regarde, haut: 0.97 + 0.04 * regarde, yeux: 1 + 0.2 * regarde }
    },
    devant: (t, d, a) => {
      const leve = pendant(d % 7000, 5000, 6800, 380)
      const m = main(a, 'droit')
      const estAllume = leve < 0.1 && t % 1100 < 860
      const clair = Math.floor(t / 220) % 2 === 0
      const y = -4.9 * leve

      return [
        ...(estAllume ? rond(15.8, 8.6, 8.4, voile(140, 210, 255, clair ? 0.24 : 0.14)) : []),
        [18.6, 13.4, 6, 0.9, ACIER],
        [20.8, 9.8, 0.9, 3.6, '#a9b4c4'],
        [19.2, 14.3, 0.9, 1.7, '#5b6675'],
        [23.2, 14.3, 0.9, 1.7, '#5b6675'],
        [20.3, 12.9, 1.9, 0.6, estAllume ? '#ffe680' : ORANGE],
        ...trait(m.x + 0.6, m.y, 20, 12.6, 0.7, FONTE),
        ...(estAllume ? [...etoile(20.4, 12.8, clair ? 4 : 2.6, clair ? BLANC : CIEL), ...[0, 1, 2].flatMap(i => gerbe(((t + i * 200) % 600) / 600, 20.4, 12.6, 3, 5 + i, ['#ffe680', ORANGE], 0.7))] : []),
        ...surLui(a, [
          [4.5, 5.7 + y, 11, 5.6, '#566379'],
          [5.4, 11.3 + y, 9.2, 0.9, '#47536a'],
          [6, 7.1 + y, 8.4, 2.4, estAllume && clair ? '#9fe0ff' : '#12343b'],
          [6.6, 7.5 + y, 2, 0.6, 'rgba(255,255,255,0.55)'],
        ]),
      ]
    },
  },
  {
    // Le gros bouton rouge : il hésite, il tape, et on ne sait jamais ce qui va sortir.
    cle: 'commande-bouton',
    pose: 'travail',
    geste: 'commande',
    boucleMs: BOUTON_MS * 3,
    allure: (t, d) => {
      const c = d % BOUTON_MS
      const leve = monte(c, 300, 900) - monte(c, 1800, 2000)
      const surprise = pendant(c, 2100, 4700)
      const choc = Math.floor(d / BOUTON_MS) % 3 === 2 ? pendant(c, 2150, 2900, 220) : 0

      return { rx: c < 900 ? 1.2 : c < 1900 ? 1.2 * Math.sign(onde(c, 800)) : 1, ry: c < 2000 ? 0.5 : -0.5 * surprise, droit: 4 * leve - 2.2 * pendant(c, 1850, 2500) + 1.5 * surprise * (1 - choc), dx: -2 * choc + 0.2 * onde(t, 480) * leve, estSonne: choc > 0.5, yeux: 1 + 0.45 * surprise, large: 1 - 0.1 * choc, haut: 1 + 0.06 * leve - 0.08 * pendant(c, 1900, 2400), sourit: c > 3700 && c < 5200 }
    },
    devant: (_, d) => {
      const c = d % BOUTON_MS
      const quoi = Math.floor(d / BOUTON_MS) % 3
      const bas = 0.9 * pendant(c, 1920, 2600, 160)
      const p = borner((c - 2150) / 2400, 0, 1)
      const sorti = pendant(c, 2150, 4700, 260)

      return [
        ...(p <= 0 || p >= 1
          ? []
          : quoi === 0
            ? [...bouffees(c, 21.2, 12, 4, 800, 3, 1.5), ...placer(FUSEE, 19.1, 7 - 22 * p * p, 0.95), [20.4, 12.6 - 22 * p * p, 1.4, 1.6 + bond(c, 440), ORANGE] as Pixel, [20.8, 12.6 - 22 * p * p, 0.6, 1.2, '#ffe680'] as Pixel]
            : quoi === 1
              ? [...placer(BOUQUET, 19, 12 - 5 * sorti, 0.95), ...gerbe((c - 2150) / 1500, 21.2, 9, 10, 7, VIF)]
              : [...Array.from({ length: 5 }, (_, i): Pixel => [19.4 - 0.6 * i * sorti, 11.4 - i * 0.75 * sorti, 1.2, 0.5, ACIER]), ...placer(GANT, 17.2 - 1.8 * sorti + 0.3 * onde(c, 480), 10.8 - 4.6 * sorti, 0.95)]),
        [19.2, 11.7 + bas, 4, 1.3, '#ff4a3d'],
        [19.6, 11.7 + bas, 1.6, 0.4, '#ffb3ab'],
        [18.4, 12.7, 5.6, 3.3, FONTE],
        [18.4, 12.7, 5.6, 0.5, ACIER],
        [19, 14.1, 4.4, 0.8, OR],
        ...[19.6, 21, 22.4].map((x): Pixel => [x, 14.1, 0.6, 0.8, NOIR]),
      ]
    },
  },
]
