import type { Allure, Pixel } from '../bot'
import { avance, BLANC, bond, colle, ecrire, grossir, largeurMot, NOIR, onde, pendant, suite } from './outils'
import { rires } from './rieur'
import { auPas, confettis, dePetit, eclat, fumee, mainDroite, milieu, poussiere, PRES, type Scene, scintille, sonnailles } from './scene'

const temperaments = ['rieur'] as const

/** Plié de rire. */
const hilare = (t: number): Partial<Allure> => ({ sourit: true, haut: 1 - 0.1 * bond(t, 140), large: 1 + 0.03 * bond(t, 140), gauche: -0.8, droit: -0.8, dx: 0.25 * onde(t, 120) })

const TREBUCHE = 1500
const ECRASE = 3080
const crochePied: Scene = {
  cle: 'croche-pied',
  temperaments,
  vient: true,
  dureeMs: 4300,
  grand: {
    allure: t =>
      t > TREBUCHE + 150 && t < ECRASE
        ? hilare(t)
        : t >= ECRASE && t < 4000
          ? // Bien fait : il saute sur une patte.
            { yeux: 1.6, dy: -2.4 * bond(t - ECRASE, 300), gauche: 2.6, droit: 2.6, pattes: [0, 0, 0, 2.4], rx: 0.8 }
          : { rx: t < 1000 ? 0.9 * pendant(t, 200, 1000, 150) : -1.2 * pendant(t, 1000, TREBUCHE + 100, 100), ry: -0.6 * pendant(t, 1000, TREBUCHE + 100, 100) },
    devant: (t, a) => {
      // Il regarde ailleurs, et son gros soulier s'avance.
      const sort = suite(t, [1050, 0], [1400, 1], [ECRASE + 60, 1], [ECRASE + 320, 0])
      const x = 15 + 4.6 * sort
      const gonfle = t > ECRASE && t < 3500 ? 1 + 0.3 * bond(t, 140) : 1
      const y = 16 + (t > ECRASE ? a.dy : 0)

      return sort === 0
        ? []
        : [
            ...[0, 1, 2].map((i): Pixel => [14.4 + ((x - 14.4) / 3) * i, y - 2, (x - 14.4) / 3 + 0.1, 1.3, i % 2 === 0 ? '#f4f1ea' : '#4f8fe8']),
            ...grossir([[x, y - 2.4, 2.2, 1.9, '#e5484d'], [x + 1.6, y - 1.7, 2.4, 1.3, '#e5484d'], [x, y - 0.5, 4.3, 0.5, BLANC], [x + 0.6, y - 2, 0.9, 0.4, BLANC]], sort * gonfle, x + 2, y),
            ...(t > 1750 && t < ECRASE - 100 ? rires(t) : []),
          ]
    },
  },
  petit: {
    allure: t => {
      if (t < TREBUCHE) {
        return { rx: -1.2, sourit: t < 1000, dx: suite(t, [1000, 0], [TREBUCHE, -4.5]), pattes: t > 1000 ? auPas(t * 1.4) : [0, 0, 0, 0], gauche: t > 1000 ? onde(t, 260) : 0, droit: t > 1000 ? -onde(t, 260) : 0 }
      }

      return t < 2650
        ? { dx: suite(t, [TREBUCHE, -4.5], [1750, -9.5], [1950, -10.5]), dy: -5 * Math.sin(Math.PI * avance(t, TREBUCHE, 1750)), haut: suite(t, [TREBUCHE, 1], [1700, 1.05], [1780, 0.36], [1900, 0.45]), large: suite(t, [TREBUCHE, 1], [1700, 0.95], [1780, 1.35], [1900, 1.25]), estSonne: t > 1750, gauche: 2.4, droit: 2.4 }
        : t < ECRASE
          ? // Il se relève, le regarde, et vise le soulier.
            { dx: suite(t, [2650, -10.5], [2900, -8], [ECRASE, -4]), haut: suite(t, [2650, 0.45], [2800, 1.08], [2900, 0.9], [ECRASE, 1]), large: suite(t, [2650, 1.25], [2800, 0.96], [2900, 1.05], [ECRASE, 1]), yeux: 0.6, rx: -1.4, dy: -9 * Math.sin(Math.PI * avance(t, 2880, ECRASE)) }
          : { dx: suite(t, [ECRASE, -4], [3500, -4], [4300, -4]), sourit: true, dy: t < 4060 ? -2.4 * bond(t - ECRASE, 245) : 0, gauche: 2 * pendant(t, ECRASE, 4200), droit: 2 * pendant(t, ECRASE, 4200) }
    },
    devant: (t, a) => (t > 1800 && t < 2650 ? sonnailles(t, a) : []),
  },
  vole: (t, { x }) => [...poussiere(x - 4.6, avance(t, 1740, 2200)), ...eclat(PRES, 14.4, 3.6, avance(t, ECRASE, ECRASE + 200))],
  sons: [{ t: TREBUCHE, son: 'petit-lance' }, { t: 1750, son: 'petit-tombe' }, { t: ECRASE, son: 'aie' }, { t: 3500, son: 'petit-blague' }],
}

const LANCE = 1050
const SPLATCH = 1400
const RENVOI = 3000
const RECOIT = 3230
/** La crème sur sa figure, avec deux trous pour les yeux ; `reste` la fait fondre. Dans la grille du petit. */
const creme = (a: Allure, reste: number): Pixel[] => {
  const c = '#fff6e0'

  return reste <= 0
    ? []
    : colle(a, [
        ...grossir([[3.2, 5.4, 13.6, 5.6, c], [4.6, 4.2, 10.8, 1.5, c], [2.2, 6.6, 1.4, 3, c], [16.4, 6.6, 1.4, 3, c], [4.2, 10.8, 2, 2.3 * reste, c], [9, 10.8, 1.8, 1.5 * reste, c], [13.6, 10.8, 1.7, 3 * reste, c], [5.2, 5, 4, 0.8, '#ffe2a8'], [12, 9.6, 3.6, 0.8, '#ffe2a8']], 0.35 + 0.65 * reste, 10, 7.5),
        // La cerise, sur l'antenne.
        [8.3, -2.9, 3.4, 3, '#e5264a'], [9, -2.4, 0.9, 0.9, '#ffb3c0'],
      ])
}
const tarte = (x: number, y: number): Pixel[] => [[x - 3, y, 6, 1.3, '#d99a4e'], [x - 2.5, y + 1.2, 5, 0.6, '#b87a3d'], [x - 2.7, y - 1.4, 5.4, 1.6, '#fff6e0'], [x - 1.5, y - 2.3, 3, 1.1, '#fff6e0'], [x - 0.6, y - 3.2, 1.2, 1.1, '#e5264a']]
const aLaCreme: Scene = {
  cle: 'tarte',
  temperaments,
  dureeMs: 4600,
  grand: {
    allure: t =>
      t > SPLATCH + 150 && t < RECOIT
        ? hilare(t)
        : t >= RECOIT
          ? { yeux: 1.5, sourit: t > 3700, haut: suite(t, [RECOIT, 0.9], [3400, 1]), dx: suite(t, [RECOIT, -1.2], [3500, 0]) }
          : { droit: suite(t, [200, 0], [500, 1.2], [700, 1.2], [950, 3.6], [LANCE, 0.4], [1400, 0]), dx: suite(t, [700, 0], [950, -1.6], [LANCE, 1.2], [1400, 0]), rx: 1 * pendant(t, 100, 1550, 200), sourit: t > 250 && t < 800 },
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const tache = suite(t, [RECOIT, 1], [3700, 1], [4400, 0])

      return [
        ...(t < LANCE ? grossir(tarte(x + 0.8, y - 1.6), suite(t, [200, 0], [480, 1]), x, y) : []),
        ...(t > SPLATCH + 250 && t < RECOIT - 100 ? rires(t) : []),
        ...(t >= RECOIT ? colle(a, grossir([[12, 9.4, 3.2, 2, '#fff6e0'], [12.6, 8.9, 1.8, 3.4, '#fff6e0'], [13.6, 12, 0.8, 1.2, '#fff6e0']], tache, 13.4, 10)) : []),
      ]
    },
  },
  petit: {
    allure: t =>
      t < SPLATCH
        ? t < LANCE
          ? { sourit: true, gauche: pendant(t, 150, LANCE, 150) * (2.8 + onde(t, 300)), rx: -0.8 }
          : { rx: -1.4, ry: -0.5, yeux: 1.7 }
        : t < 2950
          ? { haut: suite(t, [SPLATCH, 0.8], [1560, 1.08], [1700, 1]), large: suite(t, [SPLATCH, 1.15], [1560, 0.96], [1700, 1]), dx: suite(t, [SPLATCH, 2.5], [1700, 0]), yeux: t < 2000 ? 0 : 1.2, sourit: t > 2450, gauche: -0.6, droit: -0.6 }
          : { sourit: true, gauche: suite(t, [2950, -0.6], [RENVOI, 3.4], [3250, 0]) + 1.6 * pendant(t, 3400, 4300, 150) * bond(t, 240), droit: 1.6 * pendant(t, 3400, 4300, 150) * bond(t, 240), dy: t > 3400 && t < 4300 ? -2 * bond(t - 3400, 300) : 0 },
    devant: (t, a) => {
      if (t < SPLATCH) {
        return []
      }
      // Deux yeux s'ouvrent dans la crème, puis une langue fait le tour.
      const ouvre = t > 2000
      const yeux: Pixel[] = t > 2450 ? [[5.3, 8.3, 0.9, 0.9, NOIR], [6.2, 7.4, 0.9, 0.9, NOIR], [7.1, 8.3, 0.9, 0.9, NOIR], [12, 8.3, 0.9, 0.9, NOIR], [12.9, 7.4, 0.9, 0.9, NOIR], [13.8, 8.3, 0.9, 0.9, NOIR]] : ouvre ? [[5.8, 6.9, 1.9, 2.6, NOIR], [12.3, 6.9, 1.9, 2.6, NOIR], [6, 7.2, 0.7, 0.8, BLANC], [12.5, 7.2, 0.7, 0.8, BLANC]] : []
      const q = avance(t, 2250, 2900)
      const langue: Pixel[] = q > 0 && q < 1 ? [[6 + 6 * q, 10.6 - 1.6 * Math.sin(q * Math.PI), 2.6, 1.7, '#ff6f91']] : []

      return [...creme(a, suite(t, [SPLATCH, 1], [2400, 0.95], [2950, 0.72])), ...colle(a, [...yeux, ...langue])]
    },
    emporte: (_, a) => [...creme(a, 0.72), ...colle(a, [[5, 8.3, 0.9, 0.9, NOIR], [5.9, 7.4, 0.9, 0.9, NOIR], [6.8, 8.3, 0.9, 0.9, NOIR], [11, 8.3, 0.9, 0.9, NOIR], [11.9, 7.4, 0.9, 0.9, NOIR], [12.8, 8.3, 0.9, 0.9, NOIR]])],
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    const gouttes = avance(t, SPLATCH, 1900)

    return gouttes > 0 && gouttes < 1 ? [0, 1, 2, 3, 4, 5, 6].map((i): Pixel => [c + Math.cos((i / 6) * Math.PI) * 8 * Math.sqrt(gouttes) - 0.5, 12 - Math.sin((i / 6) * Math.PI) * 5 * Math.sqrt(gouttes) + 4.5 * gouttes ** 2, 1.1 * (1 - 0.6 * gouttes), 1.1 * (1 - 0.6 * gouttes), '#fff6e0']) : []
  },
  vole: (t, { vers, r }) => {
    const p = avance(t, LANCE, SPLATCH)
    const q = avance(t, RENVOI, RECOIT)
    const but = vers(0, 12)
    const de = vers(-4.5, 11.5)
    const x = 19 + (but.x - 19) * p
    const y = 6.5 + (but.y - 6.5) * p - 5 * Math.sin(p * Math.PI)

    return [
      ...(p > 0 && p < 1 ? grossir(tarte(x, y), 1 + (r - 1) * p, x, y) : []),
      ...(q > 0 && q < 1 ? [[de.x + (13.4 - de.x) * q, de.y + (10 - de.y) * q - 4 * Math.sin(q * Math.PI), 1.9, 1.6, '#fff6e0'] as Pixel] : []),
    ]
  },
  sons: [{ t: LANCE, son: 'lance' }, { t: SPLATCH, son: 'splat' }, { t: 2300, son: 'miam' }, { t: RECOIT, son: 'splat' }],
}

const BOUM = 1480
const BASCULE = 2550
const PLAF = 2800
/** Un mur de briques avec une porte peinte, dans la grille du petit. */
const mur = (p: number): Pixel[] =>
  p <= 0.02
    ? []
    : ([
        [-4, 22, 28, 22, '#b9603f'],
        ...[0, 1, 2, 3].flatMap(i => [[-4 + (i % 2) * 2, 20.6 - i * 5.2, 6, 0.6, '#8f452b'], [15 + (i % 2) * 2, 20.6 - i * 5.2, 7, 0.6, '#8f452b']] as const),
        [3, 17.6, 14, 17.6, '#5b3a22'],
        [4, 16.6, 12, 16.6, '#8a5a34'],
        [5.4, 15, 9.2, 5.6, '#a5713f'],
        [5.4, 7.6, 9.2, 5.8, '#a5713f'],
        [13.4, 9, 1.5, 1.5, '#f0cf6b'],
      ] as readonly (readonly [number, number, number, number, string])[]).map(([x, y, l, h, c]): Pixel => [x, 16 - y * p, l, h * p, c])
const fausse: Scene = {
  cle: 'fausse-porte',
  temperaments,
  dureeMs: 4500,
  grand: {
    allure: t =>
      t > BOUM + 100 && t < BASCULE
        ? hilare(t)
        : t >= BASCULE
          ? // Ça ne devait pas se passer comme ça.
            { yeux: 1 + 0.6 * pendant(t, BASCULE, 3900, 120), rx: 1.1 * pendant(t, BASCULE, 4300, 150), gauche: 1.5 * pendant(t, 3300, 4200, 200), droit: 1.5 * pendant(t, 3300, 4200, 200), haut: 1 + 0.06 * pendant(t, BASCULE, 3100, 120) }
          : { rx: 1 * pendant(t, 100, BOUM, 200), droit: pendant(t, 250, 1400, 200) * (2.2 + 0.5 * onde(t, 260)), sourit: t > 700 && t < 1300 },
    devant: t => (t > BOUM + 200 && t < BASCULE - 50 ? rires(t) : []),
  },
  petit: {
    derriere: t => (t < BASCULE ? mur(suite(t, [200, 0], [600, 1.05], [720, 1])) : []),
    allure: t =>
      t < BOUM
        ? { sourit: t > 700 && t < 1250, ry: -0.6 * pendant(t, 300, 750, 100), yeux: 1.15, droit: pendant(t, 750, 1250, 120) * (2.4 + onde(t, 280)), dx: suite(t, [1200, 0], [1340, -2.5], [BOUM, 0]), dy: -4 * Math.sin(Math.PI * avance(t, 1340, BOUM)), pattes: t > 1200 ? auPas(t * 2) : [0, 0, 0, 0] }
        : t < BASCULE
          ? // Aplati contre la peinture, puis il glisse jusqu'en bas.
            { large: suite(t, [BOUM, 1.35], [1750, 1.28], [2050, 1]), haut: suite(t, [BOUM, 1.05], [1750, 1.02], [2050, 0.9], [2250, 1]), dy: suite(t, [BOUM, -4], [1700, -4], [2050, 0]), gauche: 2.2, droit: 2.2, estSonne: true }
          : { yeux: suite(t, [BASCULE, 1.1], [PLAF, 1.4], [3300, 1]), rx: 1.3 * onde(t - PLAF, 700) * pendant(t, PLAF + 50, 3500, 80), sourit: t > 3550, gauche: 2.2 * pendant(t, 3500, 4300, 150), droit: 2.2 * pendant(t, 3500, 4300, 150), haut: 1 - 0.08 * pendant(t, PLAF - 60, PLAF + 200, 60) },
    devant: (t, a) => (t > 1800 && t < BASCULE ? sonnailles(t, a) : []),
  },
  entre: (t, loin, tr = fr => fr) => {
    const c = milieu(loin)
    const mot = tr('SORTIE')
    const k = 0.44
    const l = largeurMot(mot, k) + 1.4
    const s = suite(t, [450, 0], [680, 1], [BASCULE - 120, 1], [BASCULE + 60, 0])
    const panneau = grossir([[c - l / 2, 2.4, l, 3.2, '#149a4c'], ...ecrire(mot, c - l / 2 + 0.7, 2.9, k, BLANC)], s, c, 6)
    // Le mur tombe vers l'avant ; l'ouverture de la porte passe pile autour de lui.
    const bascule = avance(t, BASCULE, PLAF)
    const hauteur = 22 * Math.cos((bascule ** 1.6 * Math.PI) / 2)
    const fond = 1 - avance(t, 3500, 4200)
    const teinte = (rvb: string) => `rgba(${rvb},${fond.toFixed(2)})`
    const tombe: Pixel[] =
      t < BASCULE || fond === 0
        ? []
        : bascule < 1
          ? [[-4, 16 - hauteur, 8, hauteur, teinte('201,162,112')], [16, 16 - hauteur, 8, hauteur, teinte('201,162,112')], [4, 16 - hauteur, 12, hauteur * 0.22, teinte('201,162,112')], [-4, 16 - hauteur, 28, Math.min(1, hauteur * 0.08), teinte('143,69,43')]]
          : [[-7, 15, 10.5, 1.7, teinte('201,162,112')], [16.5, 15, 10.5, 1.7, teinte('201,162,112')], [-7, 16.3, 34, 0.9, teinte('143,69,43')]]

    return [...panneau, ...dePetit(loin, tombe), ...eclat(c, 11, 4.6, avance(t, BOUM, BOUM + 220)), ...poussiere(c, avance(t, PLAF, 3450), 1.6)]
  },
  sons: [{ t: BOUM, son: 'petit-tombe' }, { t: PLAF, son: 'tape' }, { t: 3550, son: 'petit-blague' }],
}

const JETTE = 900
const POSEE = 1250
const GLISSE = 1750
const OUST = 2500
const peau = (x: number, y: number): Pixel[] => [[x - 2.1, y - 0.9, 1.9, 0.9, '#ffd84d'], [x + 0.3, y - 0.9, 1.9, 0.9, '#ffd84d'], [x - 0.6, y - 2, 1.2, 1.9, '#ffe680'], [x - 0.4, y - 2.4, 0.8, 0.5, '#7a4a2b'], [x - 1.3, y - 1.4, 0.9, 0.7, '#e6b93a']]
const banane: Scene = {
  cle: 'banane',
  temperaments,
  dureeMs: 4000,
  grand: {
    allure: t =>
      t > GLISSE + 200 && t < 3700
        ? { ...hilare(t), rx: 1.1 }
        : { droit: suite(t, [150, 0], [400, 1.2], [700, 1], [820, 3.2], [JETTE, 0.5], [1200, 0]), rx: 1 * pendant(t, 100, GLISSE, 200), haut: 1 - 0.05 * bond(t, 160) * pendant(t, 400, 700, 60), ry: -0.6 * pendant(t, 1250, GLISSE, 150), gauche: 0.8 * pendant(t, 1250, GLISSE, 150) },
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const reste = suite(t, [400, 1], [760, 0])
      // Il mange la banane, puis jette la peau, l'air de rien.
      const fruit: Pixel[] = [[x - 0.5, y - 3.2 - 2.6 * reste, 1.3, 2.6 * reste + 0.4, '#fff3b8'], [x - 0.9, y - 2.9, 2.1, 2.8, '#ffd84d'], [x - 2, y - 2, 1.2, 1.6, '#ffd84d'], [x + 1.1, y - 2, 1.2, 1.6, '#ffd84d']]

      return [...(t < JETTE ? grossir(fruit, suite(t, [150, 0], [380, 1]), x, y) : []), ...(t > GLISSE + 300 && t < 3600 ? rires(t) : [])]
    },
  },
  petit: {
    disparaitA: OUST,
    allure: t => {
      const p = avance(t, GLISSE, OUST)

      return t < GLISSE
        ? { rx: 1.2, sourit: t < 1300, yeux: 1, dx: suite(t, [1300, 0], [GLISSE, 9]), pattes: t > 1300 ? auPas(t * 1.3) : [0, 0, 0, 0], gauche: t > 1300 ? onde(t, 280) : 0, droit: t > 1300 ? -onde(t, 280) : 0 }
        : { dx: 9 + 76 * p * (0.5 + 0.5 * p), dy: -3.5 * Math.sin(Math.PI * Math.min(1, p * 2.6)), haut: (1 - 0.3 * Math.min(1, 5 * p)) * (1 - 0.9 * p), large: (1 + 0.15 * Math.min(1, 5 * p)) * (1 - 0.9 * p), yeux: 1.7, gauche: 3 * onde(t, 130), droit: -3 * onde(t, 130), pattes: [2, 1, 2, 1] }
    },
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    const vitesse = avance(t, GLISSE + 60, OUST)

    return [
      ...(vitesse > 0 && vitesse < 1 ? [0, 1, 2].map((i): Pixel => [c + 4 + 24 * vitesse, 11.4 + i * 1.5, 7 * (1 - vitesse), 0.4, 'rgba(236,240,248,0.7)']) : []),
      ...[0, 1, 2].flatMap(i => fumee(c + 8 + i * 9, 15, 1.5 - 0.3 * i, avance(t, GLISSE + 120 + i * 180, GLISSE + 700 + i * 180), '214,218,228', 4)),
      // Tout au loin, un bruit de casseroles.
      ...fumee(c + 38, 14.4, 2.4, avance(t, OUST, 3200), '214,218,228', 6),
      ...scintille(c + 38, 13.4, avance(t, OUST, 2900)),
    ]
  },
  vole: (t, { vers, r }) => {
    const vol = avance(t, JETTE, POSEE)
    const saute = avance(t, GLISSE, 2250)
    const efface = 1 - avance(t, 2900, 3300)
    const x = 19 + (vers(6.2, 16).x - 19) * vol - 4 * r * saute
    const y = 16 - (1 - vol) * 8 - 6 * Math.sin(vol * Math.PI) - 5 * r * Math.sin(saute * Math.PI)

    return t < JETTE ? [] : grossir(peau(x, y), efface * (1 + (r - 1) * vol), x, y)
  },
  sons: [{ t: JETTE, son: 'pique' }, { t: GLISSE, son: 'glisse' }, { t: OUST, son: 'petit-tombe' }],
}

const OUVRE = 1350
const ATTRAPE = 2050
const GOBE = 2400
const LA = 860
/** Un beau paquet, posé en (x, y) ; `ouvert` pousse le couvercle. */
const paquet = (x: number, y: number, h = 2.9, ouvert = 0): Pixel[] => [
  [x - 3.4, y - h, 6.8, h, '#8a55d6'],
  [x - 0.6, y - h, 1.2, h, '#ffc93c'],
  [x - 3.8 - 2.2 * ouvert, y - h - 0.9 - 1 * ouvert, 7.6 - 4.2 * ouvert, 1, '#a070e0'],
  ...(ouvert < 0.1 ? ([[x - 1.5, y - h - 1.7, 1.3, 0.9, '#ffc93c'], [x + 0.2, y - h - 1.7, 1.3, 0.9, '#ffc93c']] as Pixel[]) : []),
]
const boite: Scene = {
  cle: 'boite',
  temperaments,
  dureeMs: 4300,
  grand: {
    allure: t =>
      t > ATTRAPE && t < 3800
        ? hilare(t)
        : { droit: suite(t, [150, 0], [450, 1.3], [620, 2.4], [760, 0.4], [1100, 0]), rx: 1 * pendant(t, 100, ATTRAPE, 200), sourit: t > 250 && t < 900, gauche: -0.8 * pendant(t, 1100, ATTRAPE, 200), ry: -0.5 * pendant(t, 1000, OUVRE, 120) },
    devant: t => (t > ATTRAPE + 250 && t < 3700 ? rires(t) : []),
  },
  petit: {
    disparaitA: GOBE,
    allure: t =>
      t < OUVRE
        ? { ry: 1.2 * pendant(t, 700, OUVRE, 120), rx: -1 * pendant(t, 150, 700, 100), yeux: 1.25, sourit: t > 850 && t < 1200, dy: t > 850 && t < 1290 ? -2.5 * bond(t - 850, 220) : 0 }
        : { ry: -1 * pendant(t, OUVRE, ATTRAPE, 100), rx: 0.6 * onde(t, 400) * pendant(t, OUVRE + 250, ATTRAPE, 60), yeux: 1.7, gauche: suite(t, [OUVRE, 0], [1500, 2.6]), droit: suite(t, [OUVRE, 0], [1500, 2.6]), dy: -9 * Math.sin(Math.PI * avance(t, ATTRAPE, GOBE)), haut: suite(t, [ATTRAPE, 1], [2200, 1.2], [GOBE, 0.1]), large: suite(t, [ATTRAPE, 1], [2200, 0.8], [GOBE, 0.2]) },
  },
  entre: (t, loin) => {
    const c = milieu(loin)
    // Repue, la boîte hoquette, puis s'en va en petits sauts.
    const hoquet = pendant(t, GOBE + 60, 2750, 60) * bond(t, 110)
    const part = avance(t, 3250, 4050)
    const s = (t < LA ? 0 : 1) * (1 - part) * (1 + 0.1 * hoquet)
    const x = c + 12 * part * part
    const y = 16 - 2.4 * bond(t - 3250, 200) * (part > 0 ? 1 : 0)
    const ouvert = suite(t, [OUVRE, 0], [OUVRE + 90, 1], [GOBE, 1], [GOBE + 110, 0])
    const h = 2.9 - 0.3 * hoquet
    // Le ressort, et son gant blanc.
    const monte = suite(t, [OUVRE, 0], [OUVRE + 140, 1.15], [OUVRE + 260, 1], [1850, 1], [ATTRAPE, 0.55], [GOBE, 0]) + 0.06 * onde(t, 200) * pendant(t, OUVRE + 200, ATTRAPE, 80)
    const sommet = y - h - 11 * monte
    const gx = x + 1.2 * onde(t, 340) * pendant(t, OUVRE + 150, 1900, 100)
    const main: Pixel[] =
      monte > 0.03
        ? [
            ...[0, 1, 2, 3, 4].map((i): Pixel => [x - 0.9 + (i % 2) * 0.6 + ((gx - x) * i) / 5, y - h - ((y - h - sommet) * (i + 1)) / 5, 1.5, 0.6, '#a9b5c9']),
            [gx - 1.7, sommet - 2.6, 3.4, 2.8, BLANC],
            [gx - 2.6, sommet - 1.9, 1.1, 1.3, BLANC],
            ...[0, 1, 2].map((i): Pixel => [gx - 1.6 + i * 1.15, sommet - 3.9 + (t > 1850 ? 1 : 0), 0.95, 1.5, BLANC]),
            [gx - 1.7, sommet, 3.4, 0.6, '#e5484d'],
          ]
        : []

    return [...main, ...(s > 0 ? grossir(paquet(x, y, h, ouvert), s, x, y) : []), ...confettis(c, 12, avance(t, OUVRE, 2300), 10, 7), ...fumee(x, 11.5, 1.3, avance(t, 2700, 3200), '200,240,200', 4)]
  },
  vole: (t, { x: la, r }) => {
    const p = avance(t, 680, LA)
    const x = 17.5 + (la - 17.5) * p
    const y = 16 - 5 * Math.sin(p * Math.PI)

    return t < 680 || t >= LA ? [] : grossir(paquet(x, y), 1 + (r - 1) * p, x, y)
  },
  sons: [{ t: 680, son: 'pique' }, { t: OUVRE, son: 'boing' }, { t: GOBE, son: 'clic' }, { t: 2650, son: 'petit-pop' }],
}

export const SCENES_RIEUR: readonly Scene[] = [crochePied, aLaCreme, fausse, banane, boite]
