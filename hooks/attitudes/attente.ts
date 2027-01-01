// Il attend une réponse : il ne s'en va pas, mais il s'occupe.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { ACIER, anneau, BLANC, BOIS, bond, borner, bouffees, dessin, etoile, fumee, main, marche, monte, NOIR, onde, OR, ORANGE, pendant, placer, question, rond, ROUGE, SOMBRE, surLui, trait, VERT, voile } from './outils'

const MARIONNETTE = [
  dessin(['.vvv.', 'vwvwv', 'vvvvv', 'rrrrv', '.vvvv', '..vvv'], { v: VERT, w: BLANC, r: '#a01d30' }),
  dessin(['.vvv.', 'vwvwv', 'vvvvv', 'rrrrv', 'rrrrv', '.vvvv', '..vvv'], { v: VERT, w: BLANC, r: '#a01d30' }),
] as const
const BOUQUET = dessin(['.r.y.b.', 'ryrbyby', '.ygrgb.', '..ggg..', '..www..', '...w...'], { r: '#ff7a9c', y: OR, b: '#8ac6ff', g: VERT, w: '#f4f1ea' })

/** L'heure file sur sa montre pendant qu'il regarde. */
const cadran = (x: number, y: number, r: number, d: number): Pixel[] => [
  ...rond(x - r, y - r, 2 * r, OR),
  ...rond(x - r * 0.8, y - r * 0.8, r * 1.6, '#fffdf5'),
  ...trait(x, y, x + 0.72 * r * Math.sin(d / 260), y - 0.72 * r * Math.cos(d / 260), 0.45, NOIR),
  ...trait(x, y, x + 0.45 * r * Math.sin(d / 2600), y - 0.45 * r * Math.cos(d / 2600), 0.5, ROUGE),
  [x - 0.6, y - r - 0.9, 1.2, 1, OR],
]

const TRICOT_MS = 16_000

export const ATTENTE: readonly Variante[] = [
  {
    // La patte qui tape, et la montre qu'on sort pour que ça se voie.
    cle: 'attente-montre',
    pose: 'attente',
    boucleMs: 6400,
    allure: (t, d) => {
      const regarde = pendant(d % 6400, 1900, 4900)

      return { rx: 1.3 * regarde + 0.6 * (1 - regarde), ry: -0.2 * regarde, droit: -0.7 + 2.3 * regarde, gauche: -0.7, haut: 1 - 0.07 * pendant(d % 6400, 4900, 6200), yeux: 0.8 + 0.25 * regarde, pattes: [0, 0, 0, 1.2 * bond(t, 480)] }
    },
    devant: (_, d, a) => {
      const regarde = pendant(d % 6400, 1900, 4900)
      const m = main(a, 'droit')

      return regarde < 0.05 ? [] : [...trait(m.x + 0.6, m.y, 20, 2.8 + 3 * regarde, 0.35, OR), ...cadran(21.2, 4.6, 2.9 * regarde, d)]
    },
  },
  {
    // Il tricote ; l'écharpe s'allonge.
    cle: 'attente-tricot',
    pose: 'attente',
    boucleMs: TRICOT_MS,
    allure: t => ({ ry: 0.9, rx: 0.4 * onde(t, 2400), gauche: -2 + 0.45 * onde(t, 560), droit: -2 - 0.45 * onde(t, 560), haut: 0.97 + 0.01 * onde(t, 2100), yeux: 0.85 }),
    devant: (t, d, a) => {
      const c = d % TRICOT_MS
      const longueur = 15 * Math.min(1, c / 13_500) * (1 - monte(c, 14_900, 15_900))
      const g = main(a, 'gauche')
      const m = main(a, 'droit')
      const bande = (i: number) => (i % 2 === 0 ? ROUGE : '#fff3e0')
      const balance = 0.5 * onde(t, 560)

      return [
        ...trait(g.x + 1.6, g.y + 1.2 - balance, 12.3, 9.9 + balance, 0.55, BLANC),
        ...trait(m.x - 1.6, m.y + 1.2 + balance, 7.7, 9.9 - balance, 0.55, BLANC),
        ...rond(g.x + 0.9, g.y + 0.8 - balance, 1.2, '#8a55d6'),
        ...rond(m.x - 2.1, m.y + 0.8 + balance, 1.2, '#8a55d6'),
        ...[0, 1, 2].map((i): Pixel => [7.8, 12.3 + i * 1.25, 4.4, 1.25, bande(i)]),
        ...Array.from({ length: Math.ceil(longueur / 1.6) }, (_, i): Pixel => [12.2 + i * 1.6, 13.9 + 0.12 * (i % 2), Math.min(1.6, longueur - i * 1.6), 1.9, bande(i + 1)]),
        ...rond(-1.1, 13, 3, ROUGE),
        [-0.7, 13.9 + 0.3 * onde(t, 500), 2.2, 0.35, '#ff9a9d'],
        ...trait(1.6, 15.6, 7.8, 15.6, 0.3, ROUGE),
      ]
    },
  },
  {
    // Une pipe à bulles, et des points d'interrogation en fumée.
    cle: 'attente-pipe',
    pose: 'attente',
    allure: t => {
      const souffle = pendant(t % 2600, 0, 900, 300)

      return { rx: 0.9, ry: -0.6, yeux: 0.7 + 0.2 * souffle, droit: -0.3 + 0.25 * souffle, gauche: -0.7, haut: 1 + 0.05 * (1 - souffle) * bond(t, 2600), large: 1 + 0.02 * souffle }
    },
    devant: (t, _, a) => [
      ...surLui(a, [[12.4, 10.5, 5.2, 0.7, '#5b3420'], [16.6, 9.2, 2.6, 2.3, BOIS], [16.6, 9.2, 2.6, 0.6, '#5b3420']]),
      ...[0, 1, 2].flatMap(i => {
        const p = ((t + i * 2600) % 7800) / 7800

        return p > 0.97 ? [] : question(16.8 + 2.2 * p + 1.2 * onde(t + i * 900, 3100) * p, 6.6 - 14 * p - 4 * p, 0.35 + 0.75 * p, fumee(Math.min(1, p * 10) * (1 - p) * 1.1))
      }),
    ],
  },
  {
    // La pancarte : une question, trois petits points, un sablier.
    cle: 'attente-pancarte',
    pose: 'attente',
    boucleMs: 7800,
    allure: (t, d) => ({ rx: 0.5, droit: 2.4 + 0.5 * onde(t, 900) + 1.2 * pendant(d % 2600, 0, 700), gauche: -0.5, dx: 0.4 * onde(t, 1800), yeux: 1.1, haut: 1 + 0.03 * bond(t, 900) }),
    devant: (_, d, a) => {
      const m = main(a, 'droit')
      const quoi = Math.floor((d % 7800) / 2600)
      const face = pendant(d % 2600, 40, 2560, 240)
      const x = m.x + 1.2
      const y = m.y - 6.6

      return [
        [x - 0.4, m.y - 2, 0.8, 4.4, BOIS],
        [x - 4 * face, y - 1.6, 8 * face, 6.6, BOIS],
        [x - 3.5 * face, y - 1.1, 7 * face, 5.6, '#fff8ea'],
        ...(face < 0.8
          ? []
          : quoi === 0
            ? question(x - 1.3, y - 0.8, 0.72, ORANGE)
            : quoi === 1
              ? [-2.2, -0.5, 1.2].map((dx, i): Pixel => [x + dx, y + 1.5 - 0.7 * bond(d + i * 200, 800), 1, 1, ORANGE])
              : ([[x - 1.6, y - 0.6, 3.2, 0.6, BOIS], [x - 1.6, y + 3.6, 3.2, 0.6, BOIS], [x - 1.1, y, 2.2, 1.2, ORANGE], [x - 0.35, y + 1.2, 0.7, 1.4, ORANGE], [x - 1.1, y + 2.5, 2.2, 1.1, ORANGE]] as Pixel[])),
      ]
    },
  },
  {
    // À plat ventre sur son tapis, les pieds en l'air, il pianote.
    cle: 'attente-allonge',
    pose: 'attente',
    allure: t => ({ haut: 0.78 + 0.012 * onde(t, 2800), large: 1.08, dy: 1.9, dx: -0.6, yeux: 0.7, rx: 0.9 * Math.sign(onde(t, 5200)) * Math.min(1, 3 * Math.abs(onde(t, 5200))), gauche: -2, droit: -1.6, pattes: [3.1, 3.1, 3.1, 3.1] }),
    derriere: (t, _, a, peau) => [
      [-1.2, 15.3, 24.6, 0.7, '#8a55d6'],
      ...[0, 1, 2, 3, 4, 5].map((i): Pixel => [0.4 + i * 4, 15.3, 1.6, 0.7, OR]),
      // Ses pieds battent l'air derrière lui, chacun son tour.
      ...[0, 1].flatMap((i): Pixel[] => {
        const bat = onde(t + i * 700, 1400)

        return [[16 + a.dx, 13.9 - i * 0.2, 4.4 + i * 1.6, 1.3, i === 0 ? peau : '#c0653f'], [19.2 + i * 1.6 + a.dx + 0.8 * bat, 9.6 + i * 0.3, 1.3, 2.4, i === 0 ? peau : '#c0653f'], [19.2 + i * 1.6 + a.dx + 0.3 * bat, 11.8 + i * 0.3, 1.3, 2.4, i === 0 ? peau : '#c0653f']]
      }),
    ],
    devant: (t, _, __, peau) => [
      ...[0, 1, 2, 3].map((i): Pixel => [-1.2 + i * 1, 14.3 - 0.9 * bond(t + i * 110, 620), 0.85, 1.7, peau]),
      ...[0, 1, 2].map((i): Pixel => {
        const p = borner(((t % 2800) - i * 420) / 300, 0, 1) * (1 - borner(((t % 2800) - 2300) / 350, 0, 1))

        return [16.8 + i * 2, 4.6 - 0.5 * bond(t + i * 200, 1400), 1.1 * p, 1.1 * p, ORANGE]
      }),
    ],
  },
  {
    // Ça dure tellement qu'une araignée s'installe.
    cle: 'attente-araignee',
    pose: 'attente',
    boucleMs: 14_000,
    allure: (t, d) => {
      const c = d % 14_000
      const secoue = pendant(c, 11_700, 12_900)

      return { rx: c < 2000 ? 0.4 : 1.3, ry: c < 3600 ? -0.9 + 0.0003 * c : 0.1, yeux: c < 11_500 ? 0.75 : 1.3, droit: 1.2 * pendant(c, 5200, 7200) * (1 + 0.4 * onde(t, 800)), gauche: -0.6, dx: 1.1 * secoue * onde(c - 11_700, 480), haut: 0.97 + 0.01 * onde(t, 3000) }
    },
    devant: (t, d, a) => {
      const c = d % 14_000
      const y = -12 + 17.5 * monte(c, 600, 4200) - 20 * monte(c, 11_700, 12_500)
      const toile = monte(c, 7000, 10_500) * (1 - monte(c, 11_800, 12_300))
      const x = 21 + 0.5 * onde(t, 2300)
      const patte = 0.35 * onde(t, 560)
      const m = main(a, 'droit')
      const fil = 'rgba(235,240,248,0.75)'

      return [
        ...(toile > 0 ? [...trait(m.x + 1, m.y, m.x + 1 + 6 * toile, m.y - 7 * toile, 0.55, fil, 0.6), ...trait(m.x + 1, m.y, m.x + 1 + 6.5 * toile, m.y + 5 * toile, 0.55, fil, 0.6), [m.x + 3, m.y - 2.6 * toile, 0.3, 4.6 * toile, fil] as Pixel, [m.x + 4.8, m.y - 4.6 * toile, 0.3, 8 * toile, fil] as Pixel, ...surLui(a, [[11, 2.4, 4.6 * toile, 0.3, fil], [13, 2.4, 0.3, 2.6 * toile, fil]])] : []),
        [x - 0.15, -14, 0.3, Math.max(0, y + 14), fil],
        ...[-1, 1].flatMap((sens): Pixel[] => [[x + (sens > 0 ? 1 : -2.4), y + 0.4 + patte * sens, 1.4, 0.4, '#3a2a55'], [x + (sens > 0 ? 1 : -2.4), y + 1.5 - patte * sens, 1.4, 0.4, '#3a2a55'], [x + (sens > 0 ? 2.1 : -2.5), y + 0.4 + patte * sens, 0.4, 1.3, '#3a2a55']]),
        ...rond(x - 1.3, y - 0.2, 2.6, '#5a3f85'),
        [x - 0.9, y + 0.6, 0.75, 0.9, BLANC],
        [x + 0.2, y + 0.6, 0.75, 0.9, BLANC],
        [x - 0.8, y + 0.9, 0.4, 0.5, NOIR],
        [x + 0.3, y + 0.9, 0.4, 0.5, NOIR],
      ]
    },
  },
  {
    // Il s'approche, et toque à la vitre.
    cle: 'attente-toque',
    pose: 'attente',
    boucleMs: 5600,
    allure: (_, d) => {
      const c = d % 5600
      const pres = pendant(c, 500, 4300, 420)

      return { large: 1 + 0.2 * pres, haut: 1 + 0.2 * pres, yeux: 1 + 0.4 * pres, rx: 1.1 * pres * onde(c - 2700, 1500) * (c > 2700 ? 1 : 0), gauche: 0.5 * pres, droit: -0.4, pattes: marche(c, 640, c < 900 || (c > 3900 && c < 4700) ? 1 : 0) }
    },
    devant: (_, d, a, peau) => {
      const c = d % 5600
      const pres = pendant(c, 700, 2800, 260)
      const choc = (c - 1000) % 560
      const coup = pendant(choc, 0, 400, 200) * (c > 1000 && c < 2680 ? 1 : 0)

      return pres < 0.05
        ? []
        : [
            ...(c > 1100 && c < 2680 ? anneau(17.8, 4.6, 3 + choc / 145, 0.5, voile(255, 255, 255, 0.85 * (1 - choc / 560))) : []),
            // Le reflet de la vitre, puis le poing, tout près.
            ...trait(-0.6, 9.5, 3.4, 3.5, 0.5, voile(255, 255, 255, 0.3 * pres)),
            ...trait(0.8, 11.5, 5.6, 4.3, 0.5, voile(255, 255, 255, 0.3 * pres)),
            [16.9, 6.6, 2.4, 4.2 * pres, peau],
            [15.3 - 0.4 * coup, 2.3 - 0.4 * coup, (5.2 + 0.9 * coup) * pres, (4.7 + 0.9 * coup) * pres, '#a84e31'],
            [15.7 - 0.4 * coup, 2.7 - 0.4 * coup, (4.4 + 0.9 * coup) * pres, (3.9 + 0.9 * coup) * pres, peau],
            ...[0, 1, 2].map((i): Pixel => [16.7 + i * 1.1, 2.9 - 0.3 * coup, 0.35, 1.9 * pres, '#a84e31']),
          ]
    },
  },
  {
    // Le calme déplie son journal, et jette un œil par-dessus.
    cle: 'calme-journal',
    pose: 'attente',
    temperaments: ['calme'],
    poids: 2,
    boucleMs: 7000,
    allure: (_, d) => {
      const c = d % 7000
      const guette = pendant(c, 4700, 6300)

      return { dy: -0.6 - 0.9 * guette, rx: guette > 0.4 ? 0 : -0.9 + 1.8 * ((c % 1500) / 1500), ry: 0.5 - 0.6 * guette, yeux: 0.7 + 0.35 * guette, gauche: -1.9, droit: -1.9 }
    },
    devant: (_, d, a) => {
      const c = d % 7000
      const tourne = borner((c - 3000) / 600, 0, 1)
      const y = 10.2 + 0.5 * pendant(c, 4700, 6300)
      const feuille = (x: number, sens: number): Pixel[] => [
        [x, y, 7.3, 5, '#f1ece0'],
        [x + 0.7, y + 0.6, 3.6, 0.7, SOMBRE],
        ...[0, 1, 2].map((i): Pixel => [x + 0.7, y + 1.9 + i * 0.95, sens > 0 ? 3 : 5.6, 0.35, ACIER]),
        ...(sens > 0 ? [[x + 4.3, y + 1.9, 2.3, 2.2, '#b9c3d2'] as Pixel] : []),
      ]
      const l = 7.3 * Math.abs(1 - 2 * tourne)

      return [...feuille(2.7 + a.dx, 1), ...feuille(10 + a.dx, -1), [9.85 + a.dx, y, 0.3, 5, ACIER], ...(tourne > 0 && tourne < 1 ? [[tourne < 0.5 ? 10 : 10 - l, y - 0.5, l, 5.2, '#fffdf5'] as Pixel] : [])]
    },
  },
  {
    // Le rieur fait parler une chaussette.
    cle: 'rieur-chaussette',
    pose: 'attente',
    temperaments: ['rieur'],
    poids: 2,
    boucleMs: 5200,
    allure: (t, d) => {
      const parle = pendant(d % 5200, 300, 3000)

      return { rx: 1.3, droit: 2.2 + 0.4 * onde(t, 560), gauche: -0.4, dx: 0.25 * onde(t, 1000), sourit: parle < 0.5, haut: 1 + 0.05 * (1 - parle) * bond(d - 3000, 520) }
    },
    devant: (t, d, a) => {
      const c = d % 5200
      const parle = c > 300 && c < 3000
      const m = main(a, 'droit')
      const ouvre = parle && t % 560 < 290
      const x = m.x - 0.6 + (parle ? 0 : 0.4 * onde(t, 560))
      const y = m.y - (ouvre ? 5.9 : 5.2)

      return [
        ...placer(MARIONNETTE[ouvre ? 1 : 0], x, y, 0.95, parle && c < 1700 ? undefined : 5),
        [x + 1.9, m.y - 0.6, 2.8, 1.7, VERT],
        [x + 1.9, m.y + 0.3, 2.8, 0.5, '#fff3e0'],
        ...[1.3, 3.2].map((dx): Pixel => [x + dx, y + 1.3, 0.45, 0.5, NOIR]),
        ...(ouvre ? [0, 1].map((i): Pixel => [x + (c < 1700 ? -1.9 : 5.6), y + 1.8 + i * 1.3, 1.2, 0.4, OR]) : []),
      ]
    },
  },
  {
    // Le gentil a cueilli des fleurs pour toi, et n'ose pas trop.
    cle: 'gentil-bouquet',
    pose: 'attente',
    temperaments: ['gentil'],
    poids: 2,
    boucleMs: 6400,
    allure: (t, d) => {
      const tend = pendant(d % 6400, 1500, 5000, 500)

      return { rx: 1.1 * (1 - tend) * Math.sign(onde(d % 6400, 12_800) - 0.5), ry: 0.6 * (1 - tend), droit: -0.9 + 1.5 * tend, gauche: -0.9, sourit: tend > 0.6, dx: 0.5 * onde(t, 1300) * (1 - tend), pattes: [0, 0, 0.7 * (1 - tend) * bond(t, 640), 0] }
    },
    devant: (t, d, a) => {
      const tend = pendant(d % 6400, 1500, 5000, 500)
      const m = main(a, 'droit')
      const c = 0.55 + 0.5 * tend

      return [
        ...placer(BOUQUET, m.x - 2.6 * c + 1.4, m.y - 4.6 * c + 0.2 * onde(t, 900), c),
        ...surLui(a, [[4.5, 10.2, 1.7, 0.8, `rgba(255,120,140,${(0.7 * (1 - 0.5 * tend)).toFixed(2)})`], [13.8, 10.2, 1.7, 0.8, `rgba(255,120,140,${(0.7 * (1 - 0.5 * tend)).toFixed(2)})`]]),
      ]
    },
  },
  {
    // Le violent bout comme une bouilloire, trépigne, et souffle un bon coup.
    cle: 'violent-bouilloire',
    pose: 'attente',
    temperaments: ['violent'],
    poids: 2,
    boucleMs: 6600,
    allure: (t, d) => {
      const c = d % 6600
      const monteEnPression = monte(c, 200, 3600) * (1 - monte(c, 4700, 5600))

      return { haut: 1 + 0.13 * monteEnPression, large: 1 + 0.1 * monteEnPression, dx: 0.5 * monteEnPression * onde(t, 620), yeux: 1.1 - 0.5 * monteEnPression, gauche: -0.8 + 0.8 * monteEnPression, droit: -0.8 + 0.8 * monteEnPression, rx: 0.6 * (1 - monteEnPression), pattes: marche(t, 840, 2 * monteEnPression) }
    },
    devant: (t, d, a) => {
      const c = d % 6600
      const pression = monte(c, 200, 3600) * (1 - monte(c, 4700, 5600))
      const jet = pendant(c, 3000, 5200)

      return [
        ...surLui(a, [[4, 5, 12, 8 * 0.99, `rgba(255,40,20,${(0.38 * pression).toFixed(2)})`]]),
        ...surLui(a, [[6, 7.2, 1.9, 2 * a.yeux, NOIR], [12.1, 7.2, 1.9, 2 * a.yeux, NOIR]]).slice(0, pression > 0.6 ? 2 : 0),
        ...(jet > 0
          ? [-1, 1].flatMap(sens =>
              [0, 1, 2].map((i): Pixel => {
                const p = ((t + i * 400) % 1200) / 1200
                const r = (0.9 + 2 * p) * jet

                return [10 + sens * (7 + 5 * p) - r / 2, 6.4 - 1.6 * p - r / 2, r, r, fumee(0.95 * (1 - p))]
              }),
            )
          : bouffees(t, 10, 0.6, 2, 1200, 4, 0.9 * pression)),
        ...(pression > 0.7 ? [...trait(18.6, 15.7, 22, 15, 0.4, SOMBRE), ...trait(1.4, 15.7, -1, 15.1, 0.4, SOMBRE), ...etoile(20.4, 13.4, 1.6 * bond(t, 620), ORANGE)] : []),
      ]
    },
  },
]
