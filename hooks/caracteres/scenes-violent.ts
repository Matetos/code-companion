import type { Allure, Pixel } from '../bot'
import { avance, BLANC, bond, colle, ecrire, grossir, largeurMot, NOIR, onde, pendant, suite, VIF } from './outils'
import { auPas, eclat, fumee, mainDroite, milieu, noirci, pistolet, poussiere, PRES, scintille, type Scene, sonnailles } from './scene'

const temperaments = ['violent'] as const

// Le canon, quand il vise : reculé de trois pas, la patte un peu basse.
const CANON = { x: 20.7, y: 9 }
const viser = (t: number, range: number, tir: number) => {
  const vise = pendant(t, 120, range, 320)
  const recul = t > tir ? Math.exp((tir - t) / 130) : 0

  return { vise, recul, allure: { dx: -3 * vise - 1.8 * recul, droit: -0.5 * vise + 1.8 * recul, rx: 1.2 * vise, yeux: 0.9 } satisfies Partial<Allure> }
}
/** Il danse, voit le canon, et lève les pattes en tremblant. */
const menace = (t: number): Partial<Allure> =>
  t < 420
    ? { sourit: true, dy: -1.6 * bond(t, 420), gauche: 1.5 * bond(t, 420), droit: 1.5 * bond(t, 420) }
    : { rx: -1.4, yeux: 1.55, gauche: suite(t, [420, 0], [620, 3]), droit: suite(t, [420, 0], [620, 3]), dx: 0.35 * onde(t, 70), haut: 1.04 }

const TIR = 950
const TOUCHE = 1080
const CENDRES = 2800

const pan: Scene = {
  cle: 'pan',
  temperaments,
  poids: 1.6,
  dureeMs: 4100,
  grand: {
    allure: t => {
      const { allure } = viser(t, 3300, TIR)
      const souffle = pendant(t, 1700, 2500, 200)

      return { ...allure, droit: allure.droit + 1.1 * souffle, rx: allure.rx - 0.3 * souffle, sourit: t > 1350 && t < 3800 }
    },
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const filet = pendant(t, TIR + 150, 2900, 200)
      const fume = [0, 1, 2].map((i): Pixel => {
        const p = ((t + i * 260) % 780) / 780

        return [x + 6.2 + 0.7 * onde(t + i * 200, 700), y - 2.4 - 3.6 * p, 0.9 + 0.7 * p, 0.9 + 0.5 * p, `rgba(220,224,234,${(0.8 * filet * (1 - p)).toFixed(2)})`]
      })

      return [...pistolet(a, pendant(t, 240, 3400, 220)), ...(filet > 0 ? fume : [])]
    },
  },
  petit: {
    disparaitA: CENDRES,
    allure: t =>
      t < TOUCHE
        ? menace(t)
        : // Tout raide, puis il s'effrite.
          { haut: suite(t, [TOUCHE, 0.86], [1250, 1.08], [1450, 1], [2450, 1], [CENDRES, 0.17]), large: suite(t, [TOUCHE, 1.15], [1250, 0.95], [1450, 1], [2450, 1], [CENDRES, 1.2]), dx: 0.25 * onde(t, 900), gauche: -0.8, droit: -0.8 },
    devant: (t, a) => (t < TOUCHE ? [] : noirci(t - TOUCHE, a)),
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    // Le tas de cendres ouvre les yeux, et s'en va sur la pointe des pieds.
    const fuite = avance(t, 3250, 4000)
    const s = 1 - fuite
    const tx = c + 15 * fuite * fuite
    const ty = 15.9 - 0.9 * bond(t, 130) * (fuite > 0 ? 1 : 0)
    const regarde = t > 2950 && t % 500 > 90
    const tas: Pixel[] =
      t < CENDRES || s === 0
        ? []
        : [
            [tx - 2.9 * s, ty - 1.1 * s, 5.8 * s, 1.1 * s, '#2c2725'],
            [tx - 1.9 * s, ty - 2 * s, 3.8 * s, 1 * s, '#2c2725'],
            [tx - 0.8 * s, ty - 2.6 * s, 1.4 * s, 0.7 * s, '#4d4542'],
            ...(regarde ? ([[tx - 1.5 * s, ty - 1.9 * s, 1.2 * s, 1.2 * s, BLANC], [tx + 0.4 * s, ty - 1.9 * s, 1.2 * s, 1.2 * s, BLANC], [tx - 1 * s, ty - 1.5 * s, 0.4 * s, 0.5 * s, NOIR], [tx + 0.9 * s, ty - 1.5 * s, 0.4 * s, 0.5 * s, NOIR]] as Pixel[]) : []),
          ]

    return [...tas, ...fumee(c, 12.4, 5.2, avance(t, TOUCHE, 2050), '120,116,120'), ...eclat(c, 12.2, 8, avance(t, TOUCHE - 40, TOUCHE + 240)), ...fumee(c, 14.6, 2.6, avance(t, CENDRES - 150, 3300), '120,116,120', 5)]
  },
  vole: (t, { vers }) => {
    const p = avance(t, TIR, TOUCHE)
    const but = vers(-1.5, 12.4)
    const x = CANON.x + (but.x - CANON.x) * p
    const y = CANON.y + (but.y - CANON.y) * p ** 3
    const balle: Pixel[] = p > 0 && p < 1 ? [[x - 7, y + 0.2, 6, 0.4, 'rgba(255,255,255,0.55)'], [x - 1, y, 2, 0.9, '#ffd84d'], [x + 0.8, y + 0.15, 0.6, 0.6, '#ff9a2e']] : []

    return [...balle, ...eclat(CANON.x + 1.6, CANON.y + 0.2, 5, avance(t, TIR, TIR + 190))]
  },
  sons: [{ t: TIR, son: 'pan' }, { t: 2500, son: 'petit-vexe' }, { t: 3280, son: 'eclair' }],
}

const CLIC = 1050
const drapeau: Scene = {
  cle: 'drapeau',
  temperaments,
  dureeMs: 4200,
  grand: {
    allure: t => {
      const rit = t > 1500 && t < 3900

      return { ...viser(t, 3500, 99_999).allure, sourit: rit, ...(rit && { haut: 1 - 0.05 * bond(t, 150) }) }
    },
    devant: (t, a) => pistolet(a, pendant(t, 240, 3600, 220)),
  },
  petit: {
    // Il joue le mort, très mal, puis se relève en riant.
    allure: t =>
      t < CLIC
        ? menace(t)
        : t < 2500
          ? { dy: suite(t, [CLIC, 0], [1250, -4], [1450, 0]), haut: suite(t, [1400, 1], [1520, 0.42], [1640, 0.5]), large: suite(t, [1400, 1], [1520, 1.28], [1640, 1.2]), yeux: t < 2050 ? 0 : 0.6, rx: t < 2050 ? 0 : -1.4, gauche: 1.2, droit: 1.2 }
          : { haut: suite(t, [2500, 0.5], [2680, 1.1], [2850, 1]), large: suite(t, [2500, 1.2], [2680, 0.96], [2850, 1]), sourit: true, dy: t < 3900 ? -1.8 * bond(t - 2500, 350) : 0, gauche: suite(t, [2500, 1.2], [2800, 2.6], [3900, 2.2], [4200, 0]), droit: 1.2 * pendant(t, 2500, 4200, 200) },
    devant: (t, a) => (t > 1550 && t < 2050 ? sonnailles(t, a) : []),
  },
  vole: (t, { tr }) => {
    const mot = tr('PAN !')
    const c = 0.82
    const large = largeurMot(mot, c) + 1.8
    const sort = suite(t, [CLIC, 0], [CLIC + 160, 1], [3100, 1], [3400, 0])
    const tombe = suite(t, [CLIC + 120, 0], [CLIC + 330, 1.12], [CLIC + 460, 1], [2950, 1], [3150, 0])
    const haut = 5.6 * tombe
    const x = CANON.x + 1.2
    const y = CANON.y

    return sort === 0
      ? []
      : [
          [CANON.x, y, (large + 1.4) * sort, 0.5, '#c9b08a'],
          ...(tombe > 0.05 ? ([[x, y - haut, large, haut, '#fff7e6'], [x, y - haut, large, 0.35, '#e5484d'], [x, y - 0.35, large, 0.35, '#e5484d']] as Pixel[]) : []),
          ...(tombe > 0.9 ? ecrire(mot, x + 0.9, y - 4.85, c, '#e5484d') : []),
        ]
  },
  sons: [{ t: CLIC, son: 'clic' }, { t: CLIC + 140, son: 'pop' }, { t: 1500, son: 'petit-tombe' }, { t: 2500, son: 'petit-blague' }],
}

const APPUIE = 900
const ALLUME = 1650
const BOUQUET = 2750
/** La fusée attachée dans son dos, dans sa grille. */
const fusee = (a: Allure, p: number): Pixel[] =>
  colle(
    a,
    grossir(
      [[2.4, -4, 15.2, 14, '#e5484d'], [2.4, 0, 15.2, 2.2, BLANC], [4.4, -6.4, 11.2, 2.5, '#ffc93c'], [7, -8.8, 6, 2.5, '#ffc93c'], [0.6, 8.5, 2.2, 4.5, '#b8323a'], [17.2, 8.5, 2.2, 4.5, '#b8323a']],
      p,
      10,
      16,
    ),
  )

const artifice: Scene = {
  cle: 'artifice',
  temperaments,
  dureeMs: 4300,
  grand: {
    allure: t => {
      const pres = pendant(t, 80, 2300, 300)
      const fete = pendant(t, BOUQUET, 4200, 250)

      return { dx: -2.6 * pres, droit: 1.1 * pres - suite(t, [APPUIE - 120, 0], [APPUIE, 3], [2000, 3], [2300, 0]) + 2.2 * fete * bond(t, 300), gauche: 2.2 * fete * bond(t, 300), haut: 1 - 0.1 * pendant(t, APPUIE, APPUIE + 300, 90), rx: 1.1 * pendant(t, 200, 4200, 300), ry: -1.1 * pendant(t, 1900, 3900, 300), sourit: t > BOUQUET && t < 4100 }
    },
    devant: t => {
      const p = pendant(t, 150, 2300, 250)
      const tige = suite(t, [APPUIE - 120, 3.6], [APPUIE, 0.4])

      return grossir(
        [[14.9, 12.6, 5, 3.4, '#c8283c'], [14.9, 13.7, 5, 0.7, '#ffd84d'], [17, 12.6 - tige, 0.8, tige, '#8b97a8'], [15.2, 11.9 - tige, 4.4, 0.8, '#2d3340']],
        p,
        17.4,
        16,
      )
    },
  },
  petit: {
    disparaitA: BOUQUET,
    allure: t => {
      const monte = avance(t, 1850, BOUQUET)
      const s = 1 - 0.6 * monte

      return { rx: t < ALLUME ? -1.3 : 0, ry: t < ALLUME ? 0.9 * pendant(t, 950, ALLUME, 200) : 0, yeux: t < 900 ? 1.1 : 1.6, dy: -44 * monte ** 2, large: s, haut: s, dx: t > ALLUME ? 0.4 * onde(t, 60) * (1 - monte) : 0, gauche: suite(t, [ALLUME, 0], [1800, 2.8]), droit: suite(t, [ALLUME, 0], [1800, 2.8]) }
    },
    derriere: (t, a) => fusee(a, suite(t, [250, 0], [600, 1.1], [720, 1])),
    devant: (t, a) => {
      const f = t > ALLUME ? 2 + 2.5 * bond(t, 90) : 0

      return colle(a, [...(t > 560 ? ([[3.8, 10.9, 12.4, 0.9, '#f5e6c8']] as Pixel[]) : []), ...(f > 0 ? ([[4, 15.6, 3.4, f * 1.6, '#ff9a2e'], [12.6, 15.6, 3.4, f * 1.6, '#ff9a2e'], [8, 15.6, 4, f * 2, '#ffd84d']] as Pixel[]) : [])])
    },
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    const monte = avance(t, 1850, BOUQUET)
    const trainee = monte > 0 ? [0, 1, 2, 3, 4].flatMap(i => fumee(c, 15 - 4 * i, 2.2, avance(t, 1900 + i * 160, 2700 + i * 160), '214,218,228', 4)) : []
    const p = avance(t, BOUQUET, 4200)
    const bouquet =
      p > 0 && p < 1
        ? Array.from({ length: 24 }, (_, i): Pixel => {
            const angle = (i / 12) * 2 * Math.PI + (i > 11 ? 0.26 : 0)
            const r = (i > 11 ? 6 : 11) * Math.sqrt(p)
            const l = 1.3 * (1 - p)

            return [c + Math.cos(angle) * r - l / 2, -5 + Math.sin(angle) * r * 0.85 + 6 * p * p, l, l, VIF[(i > 11 ? i + 2 : i) % VIF.length] ?? BLANC]
          })
        : []

    return [...trainee, ...poussiere(c, avance(t, 1800, 2500), 1.2), ...bouquet, ...eclat(c, -5, 9, avance(t, BOUQUET, BOUQUET + 240))]
  },
  vole: (t, { x }) => {
    // L'étincelle court le long de la mèche, et le petit la regarde arriver.
    const court = avance(t, APPUIE, ALLUME)
    const debut = 19.9 + (x - 19.9) * court
    const fin = 19.9 + (x - 19.9) * suite(t, [350, 0], [700, 1])
    const meche: Pixel[] = t < ALLUME && fin > debut ? [[debut, 15.5, fin - debut, 0.35, '#c9b08a']] : []
    const feu: Pixel[] = court > 0 && court < 1 ? [[debut - 0.6, 14.9, 1.3, 1.3, '#ffd84d'], [debut - 1.2 + bond(t, 70), 14 + bond(t, 50), 0.6, 0.6, '#ff9a2e'], [debut + bond(t, 90), 13.6, 0.5, 0.5, BLANC]] : []

    return [...meche, ...feu]
  },
  sons: [{ t: APPUIE, son: 'clic' }, { t: 1850, son: 'fusee' }, { t: BOUQUET, son: 'boum' }],
}

const COUP = 1560
const ETOILE = 2400
const botte: Scene = {
  cle: 'botte',
  temperaments,
  vient: true,
  dureeMs: 3700,
  grand: {
    allure: t => ({
      dx: suite(t, [950, 0], [1380, -2.6], [COUP, 2.6], [1800, 2.2], [2300, 0]),
      haut: suite(t, [1000, 1], [1380, 0.94], [COUP, 1.05], [1900, 1]),
      rx: 1.2 * pendant(t, 700, 3400, 250),
      ry: -0.9 * pendant(t, 1700, 3000, 300),
      sourit: t > 2450 && t < 3500,
      // Il se frotte les pattes : voilà une bonne chose de faite.
      gauche: -1 + pendantInverse(t) + 1.1 * pendant(t, 2500, 3500, 200) * onde(t, 260),
      droit: -1 + pendantInverse(t) - 1.1 * pendant(t, 2500, 3500, 200) * onde(t, 260),
      pattes: [0, 0, 0, 3 * pendant(t, 1300, 1900, 100)],
    }),
    devant: (t, a) => {
      const sort = pendant(t, 850, 2500, 220)
      const x = suite(t, [1380, 13.2], [COUP, 20], [1680, 20], [2000, 13.2]) + a.dx
      const y = suite(t, [1380, 13.9], [COUP, 11.4], [1680, 11.6], [2000, 13.9])
      const jambe: Pixel[] = x - a.dx > 14.2 ? [0, 1, 2, 3, 4].map((i): Pixel => [13.9 + a.dx + ((x - a.dx - 13.9) / 5) * i, 12.9 + ((y - 12.9) / 5) * i, (x - a.dx - 13.9) / 5 + 0.1, 1.5, i % 2 === 0 ? '#f4f1ea' : '#e5484d']) : []

      return [...jambe, ...grossir([[x, y - 0.9, 1.9, 2.2, '#7a4526'], [x, y + 1, 4, 1.3, '#7a4526'], [x - 0.2, y + 2, 4.4, 0.5, '#2d1a10'], [x, y - 0.9, 1.9, 0.5, '#a5673f']], sort, x + 1.5, y + 2)]
    },
  },
  petit: {
    disparaitA: ETOILE,
    allure: t => {
      const p = avance(t, COUP, ETOILE)

      return p === 0
        ? // Il lui tourne le dos et sifflote.
          { rx: 1.5, yeux: 1, haut: 1 + 0.03 * bond(t, 300), pattes: [0, 0, 0, bond(t, 300)] }
        : { dx: 74 * p, dy: -45 * Math.sin(1.85 * p), large: 1 - 0.86 * p, haut: 1 - 0.86 * p, yeux: 1.7, gauche: 2.8 * onde(t, 110), droit: -2.8 * onde(t, 110), pattes: auPas(t * 2.5) }
    },
  },
  entre: (t, loin) => {
    const c = milieu(loin)

    return [0, 1].flatMap((i): Pixel[] => {
      const p = avance(t, 850 + i * 300, 1500 + i * 300)
      const x = c + 4 + 2.5 * p
      const y = 9.5 - 3.5 * p

      return p <= 0 || t > COUP ? [] : [[x, y + 1.2, 0.9, 0.7, '#ffd84d'], [x + 0.6, y, 0.3, 1.5, '#ffd84d'], [x + 0.6, y, 0.9, 0.4, '#ffd84d']]
    })
  },
  vole: (t, { x }) => {
    const p = avance(t, COUP, ETOILE)
    const sillage = p > 0 ? [0, 1, 2, 3].flatMap(i => fumee(x + 8 * i + 2, 16 - 45 * 0.45 * Math.sin(1.85 * (0.06 + 0.24 * i)) - 2, 1.8 - 0.25 * i, avance(t, COUP + 60 + i * 190, COUP + 700 + i * 190), '214,218,228', 4)) : []

    return [...sillage, ...eclat(PRES + 2, 12.6, 6, avance(t, COUP, COUP + 240)), ...scintille(x + 32, -2.6, avance(t, ETOILE, 2950))]
  },
  sons: [{ t: COUP, son: 'tape' }, { t: COUP + 60, son: 'petit-lance' }, { t: ETOILE, son: 'ding' }],
}
/** Les pattes le long du corps avant et après le coup. */
function pendantInverse(t: number) {
  return 1 - pendant(t, 1000, 2400, 250)
}

const ECRASE = 1620
const maillet: Scene = {
  cle: 'maillet',
  temperaments,
  vient: true,
  dureeMs: 4300,
  grand: {
    allure: t => ({
      dx: suite(t, [700, 0], [1300, -1.6], [ECRASE, 2.4], [2200, 2.4], [2600, 0]),
      haut: suite(t, [800, 1], [1300, 1.08], [ECRASE, 0.88], [1900, 0.95], [2500, 1]),
      droit: suite(t, [700, 0], [1200, 4.6], [1450, 4.6], [ECRASE, -0.8], [2200, -0.8], [2500, 1.5], [2900, 0]),
      gauche: suite(t, [700, 0], [1200, 2], [ECRASE, -0.6], [2500, 0]),
      rx: 1.1 * pendant(t, 400, 4000, 250),
      yeux: t > 2500 ? 1.1 : 0.85,
      sourit: t > 3000 && t < 4000,
    }),
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const p = pendant(t, 750, 2900, 260)
      const couche = suite(t, [1450, 0], [ECRASE, 1], [2200, 1], [2500, 0])
      // Levé, le manche monte ; abattu, il part vers la droite.
      const tx = x + 7.6 * couche
      const ty = y - 7.4 * (1 - couche) + 1.3 * couche
      const manche: Pixel[] = [0, 1, 2, 3, 4, 5].map((i): Pixel => [x - 0.5 + ((tx - x) * i) / 6, y - 0.5 + ((ty - y) * i) / 6, Math.max(1, (tx - x) / 6 + 0.1), Math.max(1, (y - ty) / 6 + 0.1), '#a5673f'])
      const l = 8.4 - 1.6 * couche
      const h = 4.6 + 2 * couche

      return grossir([...manche, [tx - l / 2, ty - h / 2, l, h, '#8490a6'], [tx - l / 2, ty - h / 2, l, 0.8, '#b9c4d6'], [tx - l / 2, ty + h / 2 - 0.9, l, 0.9, '#566176']], p, x, y)
    },
  },
  petit: {
    allure: t =>
      t < ECRASE
        ? { rx: -1.3, ry: -1 * pendant(t, 900, ECRASE + 200, 200), yeux: suite(t, [900, 1], [1200, 1.65]), haut: 1 - 0.12 * pendant(t, 1250, ECRASE + 200, 150), dx: t > 1250 ? 0.3 * onde(t, 70) : 0 }
        : {
            // En crêpe, puis « boïng », puis un peu de travers.
            haut: suite(t, [ECRASE, 0.13], [2300, 0.13], [2420, 1.5], [2560, 0.72], [2700, 1.2], [2840, 0.9], [2980, 1]),
            large: suite(t, [ECRASE, 1.7], [2300, 1.7], [2420, 0.72], [2560, 1.22], [2700, 0.9], [2840, 1.06], [2980, 1]),
            dx: 0.9 * onde(t, 620) * pendant(t, 2900, 4200, 200),
            estSonne: t < 3700,
            sourit: t >= 3700,
            gauche: 1.4 * pendant(t, 2400, 3900, 200),
            droit: 1.4 * pendant(t, 2400, 3900, 200),
          },
    devant: (t, a) => (t > 2450 && t < 3700 ? sonnailles(t, a) : []),
  },
  entre: (t, loin) => poussiere(milieu(loin), avance(t, ECRASE, 2150), 1.7),
  vole: t => eclat(PRES + 4.5, 14, 7, avance(t, ECRASE, ECRASE + 230)),
  sons: [{ t: ECRASE, son: 'boum' }, { t: 2320, son: 'boing' }],
}

export const SCENES_VIOLENT: readonly Scene[] = [pan, drapeau, artifice, botte, maillet]
