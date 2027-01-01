import type { Allure, Pixel } from '../bot'
import { avance, BLANC, bond, colle, etoile, grossir, NOIR, onde, pendant, suite } from './outils'
import { auPas, confettis, dePetit, fumee, mainDroite, milieu, PRES, type Scene, scintille } from './scene'

const bravo: Scene = {
  // Le petit danse, le grand applaudit.
  cle: 'bravo',
  dureeMs: 2600,
  grand: { allure: t => ({ sourit: true, rx: 1.2, gauche: 1.6 * bond(t, 260), droit: 1.6 * bond(t, 260), haut: 1 + 0.03 * bond(t, 260) }) },
  petit: { allure: t => ({ sourit: true, dy: -2 * bond(t, 520), dx: 1.1 * onde(t, 1300), gauche: 1.4 * pendant(t, 0, 2600) + 1.6 * onde(t, 520), droit: 1.4 * pendant(t, 0, 2600) - 1.6 * onde(t, 520) }) },
  sons: [{ t: 0, son: 'point' }],
}

const LEVIER = 620
const CHUTE = 1400
const AVALE = 1800
/** Le trou sous ses pattes, dans la grille du petit ; `p` l'ouvre. */
const trou = (p: number): Pixel[] => (p <= 0 ? [] : [[10 - 9.5 * p, 14.9, 19 * p, 2.2, '#0d1018'], [10 - 7.5 * p, 14, 15 * p, 4, '#0d1018'], [10 - 11.5 * p, 14.6, 2.4 * p, 2.6, '#a5673f'], [10 + 9.1 * p, 14.6, 2.4 * p, 2.6, '#a5673f']])
const ouvre = (t: number) => suite(t, [LEVIER + 40, 0], [LEVIER + 180, 1], [2050, 1], [2250, 0])
const trappe: Scene = {
  cle: 'trappe',
  dureeMs: 3200,
  grand: {
    allure: t => ({
      droit: suite(t, [150, 0], [420, 1.4], [500, 1.4], [LEVIER, -1.9], [1900, -1.9], [2400, 0]),
      haut: 1 - 0.07 * pendant(t, LEVIER - 60, LEVIER + 260, 90),
      rx: 1.2 * pendant(t, 150, 3000, 250),
      ry: 0.6 * pendant(t, CHUTE, 2700, 250),
      yeux: 1 + 0.2 * pendant(t, CHUTE, 2300, 200),
      sourit: t > 2300 && t < 3000,
    }),
    devant: (t, a) => {
      // Un gros levier rouge, sorti de la barre.
      const y = mainDroite(a).y

      return grossir([[15.9, 14.7, 4.6, 1.3, '#566176'], [17.7, Math.min(y, 14), 0.9, Math.max(0.7, 14.8 - y), '#a9b5c9'], [17, y - 1, 2.3, 1.8, '#e5484d'], [17.4, y - 0.7, 0.7, 0.5, '#ff9a9e']], pendant(t, 60, 2700, 200), 18, 16)
    },
  },
  petit: {
    disparaitA: AVALE,
    allure: t => {
      const p = avance(t, CHUTE, AVALE)

      return t < LEVIER + 120
        ? { sourit: true, dy: -1.4 * bond(t, 370) }
        : // Il court dans le vide, regarde en bas, te regarde, puis comprend.
          { yeux: 1.6, ry: t < 1080 ? 1.3 : 0, rx: 0, pattes: auPas(t * 3), gauche: suite(t, [CHUTE - 200, 0], [CHUTE, 3.2]), droit: suite(t, [CHUTE - 200, 0], [CHUTE, 3.2]), dy: -1.2 * pendant(t, LEVIER + 120, CHUTE, 150) + 2 * p * p, large: 1 - 0.95 * p * p, haut: 1 - 0.95 * p * p }
    },
    derriere: t => trou(ouvre(t)),
  },
  entre: (t, loin) => [...(t >= AVALE ? dePetit(loin, trou(ouvre(t))) : []), ...fumee(milieu(loin), 14.8, 2.6, avance(t, 2150, 2900), '214,218,228', 5)],
  sons: [{ t: LEVIER, son: 'clic' }, { t: CHUTE, son: 'chute' }, { t: 2180, son: 'tape' }],
}

const TAPE = 1400
const tope: Scene = {
  cle: 'tope',
  vient: true,
  dureeMs: 2900,
  grand: {
    allure: t => ({
      dx: suite(t, [900, 0], [1150, 1], [TAPE, 4], [1900, 2.4], [2600, 0]),
      dy: -1.6 * Math.sin(Math.PI * avance(t, 1180, 1640)),
      haut: 1 - 0.1 * pendant(t, 950, 1200, 100),
      droit: suite(t, [850, 0], [1150, 1.4], [TAPE, 0.6], [1700, 0], [2000, 0]),
      gauche: 2.2 * pendant(t, 1600, 2600, 200) * bond(t, 260),
      rx: 1.2 * pendant(t, 500, 2700, 200),
      sourit: t > 800 && t < 2700,
    }),
  },
  petit: {
    allure: t => ({
      dx: suite(t, [900, 0], [1150, 1], [TAPE, -1.6], [1900, 0]),
      dy: -5.5 * Math.sin(Math.PI * avance(t, 1130, 1680)) - 1.8 * bond(t, 300) * pendant(t, 1750, 2700, 100),
      haut: 1 - 0.14 * pendant(t, 900, 1160, 100),
      gauche: suite(t, [850, 0], [1150, 3.6], [TAPE, 3.6], [1900, 1.2], [2600, 0]),
      droit: 2 * pendant(t, 1700, 2700, 200),
      rx: -1.2,
      sourit: true,
    }),
  },
  vole: t => [...scintille(PRES + 0.1, 9.2, avance(t, TAPE - 40, TAPE + 300)), ...confettis(PRES, 9, avance(t, TAPE, 2500), 12, 8)],
  sons: [{ t: TAPE, son: 'tape' }, { t: TAPE + 120, son: 'point' }],
}

const ASPIRE = 2050
const soucoupe: Scene = {
  cle: 'soucoupe',
  dureeMs: 3600,
  grand: {
    allure: t => {
      const salue = pendant(t, 2150, 3400, 250)

      return { rx: 1.1 * pendant(t, 250, 3300, 250), ry: -1 * pendant(t, 250, 3300, 300), yeux: 1 + 0.45 * pendant(t, 300, 1900, 200), gauche: 1.4 * pendant(t, 500, 1700, 200), droit: 1.4 * pendant(t, 500, 1700, 200) + salue * (3 + 1.2 * onde(t, 380)), sourit: salue > 0.5 }
    },
  },
  petit: {
    disparaitA: ASPIRE,
    allure: t => {
      const p = avance(t, 1050, ASPIRE)
      const s = 1 - 0.85 * p * p

      return { yeux: t < 900 ? 1.1 : 1.5, ry: -1.1 * pendant(t, 400, 1300, 200), sourit: t > 1450, dy: -29 * p * p, dx: 0.8 * onde(t, 500) * p * (1 - p) * 4, large: s, haut: s, gauche: 2.4 * p + onde(t, 300) * p, droit: 2.4 * p - onde(t, 300) * p, pattes: auPas(t).map(v => v * Math.min(1, 4 * p)) as unknown as Allure['pattes'] }
    },
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    // Elle arrive de très loin, et repart comme une flèche.
    const s = suite(t, [150, 0], [800, 1], [2350, 1], [3050, 0])
    const x = c + suite(t, [150, 26], [800, 0], [2350, 0], [2550, -1.5], [3050, 30])
    const y = suite(t, [150, -14], [800, 0.6], [2350, 0.6], [2550, 1.4], [3050, -16]) + 0.3 * onde(t, 700)
    const rayon = pendant(t, 850, 2250, 180)
    const faisceau = rayon > 0 ? [0, 1, 2, 3, 4, 5].map((i): Pixel => [c - 1.8 - 0.55 * i, 2 + i * 2.35, 3.6 + 1.1 * i, 2.35, `rgba(150,255,190,${((0.5 - 0.055 * i) * rayon).toFixed(2)})`]) : []

    return [
      ...faisceau,
      ...grossir(
        [
          [x - 2.4, y - 2.6, 4.8, 2.2, 'rgba(160,230,255,0.85)'],
          [x - 1.6, y - 3.2, 3.2, 0.8, 'rgba(160,230,255,0.85)'],
          [x - 0.8, y - 1.9, 1.6, 1.5, '#4bd07c'],
          [x - 0.6, y - 1.6, 0.4, 0.5, NOIR],
          [x + 0.2, y - 1.6, 0.4, 0.5, NOIR],
          [x - 5, y - 0.5, 10, 1.2, '#b9c4d6'],
          [x - 3.6, y + 0.7, 7.2, 0.7, '#8490a6'],
          ...[-4, -1.6, 0.8, 3.2].map((dx, i): Pixel => [x + dx, y - 0.2, 0.9, 0.7, Math.floor(t / 130) % 4 === i ? '#fff3b0' : '#e052d8']),
        ],
        s,
        x,
        y,
      ),
    ]
  },
  sons: [{ t: 250, son: 'ovni' }, { t: 2400, son: 'eclair' }],
}

const POSE = 950
const POUF = 1500
/** Le chapeau du magicien, posé sur le petit ; `y` est son bas. */
const chapeau = (x: number, y: number): Pixel[] => [[x - 4.4, y - 8.6, 8.8, 7.8, '#3d3454'], [x - 4.4, y - 2.9, 8.8, 1.6, '#8a55d6'], [x - 6.2, y - 1.1, 12.4, 1.1, '#3d3454'], [x - 3.6, y - 7.9, 0.8, 4.6, '#6a5ca6']]
const magie: Scene = {
  cle: 'magie',
  dureeMs: 4000,
  grand: {
    allure: t => {
      const agite = pendant(t, 1000, 1550, 120)
      const salue = pendant(t, 3000, 3700, 220)

      return { rx: 1.2 * pendant(t, 100, 3000, 250), droit: 1.8 * pendant(t, 200, 2900, 250) + agite * 1.4 * onde(t, 190), gauche: 1.5 * pendant(t, 1900, 2900, 250), yeux: 1 + 0.35 * pendant(t, 2000, 2500, 120), sourit: t > 2550 && t < 3800, haut: 1 - 0.16 * salue, ry: salue }
    },
    devant: (t, a) => {
      const { x, y } = mainDroite(a)

      // La baguette, et l'étoile à son bout.
      return grossir([[x - 0.3, y - 1.6, 0.8, 1.9, NOIR], [x + 0.3, y - 3.2, 0.8, 1.8, NOIR], [x + 0.9, y - 4.4, 0.8, 1.4, BLANC], ...(pendant(t, 950, 1700) > 0 ? etoile(x + 1.4, y - 4.8, 2.4 + 0.8 * onde(t, 160)) : [])], pendant(t, 200, 3000, 200), x, y)
    },
  },
  petit: { disparaitA: POUF, allure: t => ({ sourit: t < 500, ry: -1.1 * pendant(t, 480, POSE + 200, 100), yeux: t < 500 ? 1 : 1.4, haut: 1 - 0.12 * pendant(t, POSE - 60, POSE + 200, 60) }) },
  entre: (t, loin) => {
    const c = milieu(loin)
    const s = suite(t, [300, 0], [560, 1])
    const y = suite(t, [300, 4], [700, 4.5], [POSE, 16], [1950, 16], [2200, 5.4], [3000, 5]) + 0.25 * onde(t, 800) * pendant(t, 2250, 3000)
    // À sa place, un lapin qui n'y est pour rien.
    const lapin = suite(t, [1990, 1], [3000, 1])
    const remue = 0.25 * bond(t, 240)
    const la: Pixel[] =
      t > 1950 && t < 3080
        ? [
            [c - 1.9, 8.9 - remue, 1.1, 3.6, BLANC],
            [c + 0.8, 8.9 + remue, 1.1, 3.6, BLANC],
            [c - 1.6, 9.5 - remue, 0.5, 2.4, '#ffb3c4'],
            [c + 1.1, 9.5 + remue, 0.5, 2.4, '#ffb3c4'],
            [c - 2.4, 12, 4.8, 3.9 * lapin, BLANC],
            ...(t % 800 < 110 ? ([[c - 1.5, 13.3, 0.9, 0.25, NOIR], [c + 0.6, 13.3, 0.9, 0.25, NOIR]] as Pixel[]) : ([[c - 1.4, 12.9, 0.7, 0.9, NOIR], [c + 0.7, 12.9, 0.7, 0.9, NOIR]] as Pixel[])),
            [c - 0.4, 13.9, 0.8, 0.5, '#ff7a9c'],
          ]
        : []

    return [...la, ...(t < 3080 ? grossir(chapeau(c, y), s, c, y - 4) : []), ...fumee(c, 13.5, 3.4, avance(t, POUF - 60, 2100), '200,160,240', 6), ...fumee(c, 10.5, 6.5, avance(t, 2960, 3900), '200,160,240', 9), ...fumee(c, 7, 4, avance(t, 2960, 3700), '235,225,250', 6)]
  },
  vole: (t, { vers }) => {
    const but = vers(0, 11)

    return [0, 1, 2, 3, 4].flatMap((i): Pixel[] => {
      const p = avance(t, 1050 + i * 80, 1350 + i * 80)

      return p > 0 && p < 1 ? etoile(19 + (but.x - 19) * p, 5 + (but.y - 5) * p - 5 * Math.sin(p * Math.PI), 1.7, i % 2 === 0 ? '#ffd84d' : '#e052d8') : []
    })
  },
  sons: [{ t: POSE, son: 'tape' }, { t: 1100, son: 'point' }, { t: POUF, son: 'pop' }, { t: 2980, son: 'pop' }],
}

const FLASHS = [1000, 1750] as const
const flash = (t: number) => Math.max(...FLASHS.map(f => (t >= f ? Math.exp((f - t) / 110) : 0)))
const photo: Scene = {
  cle: 'photo',
  dureeMs: 4000,
  grand: {
    allure: t => {
      const vise = pendant(t, 150, 2200, 220)

      return { rx: 1 * pendant(t, 100, 3600, 250), gauche: 0.9 * vise, droit: 0.9 * vise + 2.2 * pendant(t, 2450, 3600, 200) + 0.5 * onde(t, 150) * pendant(t, 2500, 3000, 100), haut: 1 - 0.05 * vise, sourit: t > 2450 && t < 3700 }
    },
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const p = pendant(t, 200, 2250, 220)
      const appareil: Pixel[] = [
        [3.6, 6, 12.8, 6, '#3b4252'],
        [3.6, 7.2, 12.8, 0.7, '#566176'],
        [5, 4.9, 3.2, 1.2, '#2d3340'],
        [12.4, 4.7, 2.6, 1.4, '#e8edf5'],
        [7.4, 6.6, 5.2, 5, '#20242e'],
        [8.2, 7.4, 3.6, 3.4, '#5aa9e0'],
        [8.7, 7.9, 1.1, 1.1, BLANC],
        [14.4, 8.6, 0.9, 0.9, '#e5484d'],
      ]
      // La photo sort, et il la secoue.
      const q = pendant(t, 2450, 3650, 220)
      const tirage: Pixel[] = [[x - 0.4, y - 7.4, 7, 7.8, BLANC], [x + 0.3, y - 6.7, 5.6, 5, '#35506e'], [x + 1.6, y - 4.9, 3, 2.3, '#8fb8ff'], [x + 2.9, y - 6, 0.5, 1.2, '#8fb8ff'], [x + 2.2, y - 4.3, 0.5, 0.6, NOIR], [x + 3.6, y - 4.3, 0.5, 0.6, NOIR], [x + 1.9, y - 2.7, 0.6, 0.8, '#8fb8ff'], [x + 3.7, y - 2.7, 0.6, 0.8, '#8fb8ff']]

      return [...colle(a, grossir(appareil, p, 10, 9)), ...grossir(tirage, q, x, y)]
    },
  },
  petit: {
    // Il prend la pose, deux fois, et ferme les yeux à la deuxième.
    allure: t =>
      t < 1300
        ? { sourit: true, gauche: 3 * pendant(t, 350, 1300, 180), droit: 3 * pendant(t, 350, 1300, 180), dy: -1 * pendant(t, 600, 1300, 150) }
        : t < 2200
          ? { yeux: t > FLASHS[1] - 60 ? 0 : 1.1, rx: 1.1 * pendant(t, 1300, 2200, 150), dx: 1.2 * pendant(t, 1300, 2200, 180), gauche: -1.4 * pendant(t, 1300, 2200, 180), droit: 2.8 * pendant(t, 1300, 2200, 180), haut: 1 + 0.08 * pendant(t, 1300, 2200, 180) }
          : { sourit: t > 2700, rx: -1.2, yeux: 1.25, dy: t > 2700 && t < 3800 ? -2 * bond(t - 2700, 366) : 0 },
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    const eclair = flash(t)

    return eclair < 0.04 ? [] : [[c - 8, 11, 16, 4, `rgba(255,255,255,${(0.3 * eclair).toFixed(2)})`], [c - 6.4, 9.4, 12.8, 6.6, `rgba(255,255,255,${(0.4 * eclair).toFixed(2)})`], [c - 4.6, 7.8, 9.2, 8.2, `rgba(255,255,255,${(0.5 * eclair).toFixed(2)})`]]
  },
  vole: t => {
    const eclair = flash(t)

    return eclair < 0.04 ? [] : [[11.6, 2.9, 4.4, 4.4, `rgba(255,255,255,${(0.95 * eclair).toFixed(2)})`], [9.8, 4.3, 8, 1.6, `rgba(255,255,255,${(0.9 * eclair).toFixed(2)})`]]
  },
  sons: [{ t: FLASHS[0], son: 'photo' }, { t: FLASHS[1], son: 'photo' }, { t: 2750, son: 'petit-blague' }],
}

export const SCENES_COMMUNES: readonly Scene[] = [bravo, trappe, tope, soucoupe, magie, photo]
