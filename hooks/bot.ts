import type { Compagnon, Effort, Emplacement, Etat, Geste, Humeur, Lampes, Petit, Temperament, Tenue } from '../types'
import { entrer, grandir, varianteDe } from './attitudes'
import { auSol } from './attitudes/outils'
import { A_LUI, ajuster, auVisage, corpsBidouf, dosBidouf, SUIE } from './bidouf'
import { corpsCompagnon, dosCompagnon, mainDe } from './compagnons'
import { corpsPousse, especeDe } from './pousses'
import { porter } from './cosmetiques'
import { allumer, BLANC, LAMPES_DE_BASE, ORANGE } from './couleurs'
import { peindre } from './finitions'
import { allureGadget, derriereGadget, estGadget, type Gadget, GADGETS, objetsGadget, RANGER_MS, SORTIR_MS } from './gadgets'
import { CALME } from './gadgets-outils'
import type { Mode } from './jeu'
import { aCote, CHAIR, corpsJoueur, corpsMaitre, GANT } from './maitre'
import { TEMPERAMENTS } from './temperaments'
import { voyant } from './voyant'
import { allureVoyage, estVoyage, voyageDe } from './voyages'

/** Ce qu'on voit du bot : son humeur, ce que tu lui fais subir, ou ce qu'il fait pendant une visite. */
export type Pose = Humeur | Mode | Jouet | 'pique' | 'vol' | 'lecture' | 'scene'

/** Ce que la souris lui fait vivre. */
export type Jouet = 'caresse' | 'secoue' | 'blague' | 'vexe' | Gadget

/** Un pixel du bot : x, y, largeur, hauteur, couleur. */
export type Pixel = readonly [number, number, number, number, string]

/** La grille du dessin ; les pattes touchent le bas. */
export const GRILLE = { l: 20, h: 16 }

// La silhouette de la mascotte de Claude Code, plus une antenne.
const CORPS = '#d97757'
const NOIR = '#1a1210'
/** L'éclat de ses lunettes de soleil. */
const REFLET = '#8fa3b8'
const GRIS = '#cfd6e4'
const FETE = ['#ffc93c', '#35c46a', '#19c8ff', '#e052d8', '#ff9a2e'] as const

const onde = (t: number, periode: number) => Math.sin((t / periode) * 2 * Math.PI)
const bond = (t: number, periode: number) => Math.abs(Math.sin((t / periode) * Math.PI))
const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** 0, puis 1 entre `a` et `b`, puis 0, avec des bords doux. */
const pendant = (t: number, a: number, b: number, bord = 180) => borner(Math.min((t - a) / bord, (b - t) / bord), 0, 1)

/** Tout ce qui bouge chez lui, à un instant donné. */
export type Allure = {
  /** Décalage du corps, et étirement depuis les pattes. */
  dx: number
  dy: number
  large: number
  haut: number
  /** Direction du regard. */
  rx: number
  ry: number
  /** Ouverture des yeux : 0 fermés, 1 normaux, plus grands au-delà. */
  yeux: number
  sourit: boolean
  /** Des croix à la place des yeux. */
  estSonne: boolean
  /** Hauteur de chaque bras : positif vers le haut. */
  gauche: number
  droit: number
  /** Ce que lève chaque patte, de gauche à droite. */
  pattes: readonly [number, number, number, number]
  /** Penche l'antenne, de -1 à 1 ; sinon elle suit le corps. */
  antenne?: number
  /** Des quarts de tour vers la droite : un salto, le poirier. */
  tour?: number
}

const marche = (t: number, periode: number, hauteur: number): Allure['pattes'] => {
  const a = Math.max(0, onde(t, periode)) * hauteur
  const b = Math.max(0, -onde(t, periode)) * hauteur

  return [a, b, a, b]
}

/** Écrasé à l'appel et à l'arrivée, étiré en l'air. */
const sauter = (t: number, periode: number, hauteur: number) => {
  const p = (t % periode) / periode
  const vol = p < 0.2 || p > 0.8 ? 0 : Math.sin(((p - 0.2) / 0.6) * Math.PI)
  const tasse = Math.max(pendant(p, 0, 0.2, 0.08), pendant(p, 0.8, 1, 0.08))

  return { dy: -hauteur * vol, haut: 1 + 0.1 * vol - 0.16 * tasse, large: 1 - 0.06 * vol + 0.1 * tasse }
}

/** Au repos, il s'occupe : il regarde autour de lui, s'étire, salue, tapote de la patte. */
function repos(t: number): Partial<Allure> {
  const c = t % 16_000
  const etire = pendant(c, 6000, 7600, 400)
  const salue = pendant(c, 10_000, 11_800)
  const tapote = pendant(c, 13_500, 15_000)

  return {
    rx: 1.3 * (pendant(c, 1500, 2800) - pendant(c, 3300, 4600) + pendant(c, 13_500, 15_000)),
    haut: 1 + 0.015 * onde(t, 2600) + 0.13 * etire,
    large: 1 - 0.05 * etire,
    yeux: etire > 0.5 ? 0.25 : 1,
    gauche: 2.6 * etire,
    droit: 2.6 * etire + salue * (2.6 + 1.1 * onde(t, 420)),
    sourit: salue > 0.5,
    pattes: [0, 0, 0, tapote * 0.9 * bond(t, 260)],
  }
}

function allure(pose: Pose, geste: Geste, t: number, depuis: number): Partial<Allure> {
  if (estGadget(pose)) {
    return allureGadget(pose, depuis)
  }

  if (estVoyage(pose)) {
    return allureVoyage(pose, depuis)
  }

  switch (pose) {
    case 'repos':
      return repos(t)
    case 'recu':
      return { ...sauter(depuis, 620, 3), yeux: 1.45, gauche: 2.4, droit: 2.4 }
    case 'vol':
      return { yeux: 1.3, rx: 1, ry: -0.5, gauche: 2.2 + onde(t, 260), droit: 2.2 - onde(t, 260), pattes: marche(t, 240, 1.4), haut: 1.06, large: 0.96 }
    case 'lecture':
      return { rx: onde(t, 660), ry: 0.7, yeux: 1.3, droit: 0.8, haut: 1 + 0.05 * onde(t, 130), pattes: marche(t, 130, 1.6) }
    case 'scene':
      // Son rôle est écrit dans `scenes.ts`.
      return {}
    case 'pique':
      return { ...sauter(Math.min(depuis, 559), 560, 2.4), yeux: 1.5, gauche: 2, droit: 2 }
    case 'tenu':
      // Il gigote au bout de ta souris.
      return { yeux: 1.45, haut: 1.08, large: 0.95, dx: 0.35 * onde(t, 260), gauche: 2 + 1.2 * onde(t, 240), droit: 2 - 1.2 * onde(t, 240), pattes: marche(t, 260, 1.6) }
    case 'secoue':
      return { estSonne: true, haut: 1.06, dx: 0.9 * onde(t, 170), gauche: 2.6 * onde(t, 200), droit: -2.6 * onde(t, 200), pattes: marche(t, 180, 1.8) }
    case 'caresse':
      // Il ronronne, tout aplati de bonheur.
      return { sourit: true, haut: 0.93 + 0.03 * onde(t, 480), large: 1.04, dx: 0.5 * onde(t, 960), gauche: -0.6, droit: -0.6 }
    case 'blague':
      return { sourit: depuis > 2400, rx: 0.9, yeux: 1.15, gauche: 1.2 + onde(t, 700), droit: 2.2 + 0.8 * onde(t, 500), haut: 1 + 0.03 * onde(t, 350) }
    case 'vexe':
      // Il boude : le regard ailleurs, une patte qui tape.
      return { rx: -1.5, ry: -0.5, yeux: 0.55, gauche: -0.6, droit: -0.6, haut: 0.95, pattes: [0, 0, 0, 1.1 * bond(t, 300)] }
    case 'plafond':
      // Écrasé contre le bord du haut.
      return { dy: -4.2, haut: 0.74 + 0.03 * onde(t, 200), large: 1.14, yeux: 0.45, gauche: 2.4, droit: 2.4, pattes: marche(t, 200, 1.2) }
    case 'lance':
      return { yeux: 1.6, haut: 1.06, large: 0.96, gauche: 2.6 * onde(t, 180), droit: -2.6 * onde(t, 180), pattes: marche(t, 160, 1.8) }
    case 'sonne':
      return { estSonne: true, haut: 0.86 + 0.03 * onde(t, 500), large: 1.06, dx: 0.5 * onde(t, 900), gauche: -0.8, droit: -0.8 }
    case 'ballon':
      return { rx: onde(t, 2600), ry: -0.5, gauche: -0.4, droit: 3, dx: 0.4 * onde(t, 1700), pattes: marche(t, 900, 0.9) }
    case 'parachute':
      return { sourit: true, gauche: 2.8, droit: 2.8, dx: 0.3 * onde(t, 1400), pattes: marche(t, 1200, 0.7) }
    case 'course':
      return { rx: -1.3, yeux: 1.15, haut: 1 + 0.06 * bond(t, 110), gauche: 1.8 * onde(t, 220), droit: -1.8 * onde(t, 220), pattes: marche(t, 220, 2) }
    case 'bonds':
      return { rx: -1, sourit: true, gauche: 2.6 * bond(depuis, 420), droit: 2.6 * bond(depuis, 420), haut: 0.9 + 0.16 * bond(depuis, 420), large: 1.06 - 0.1 * bond(depuis, 420) }
    case 'fusee':
      return { rx: -1.1, yeux: 1.2, gauche: -1.2, droit: -1.2, dx: 0.12 * onde(t, 90) }
    case 'eclair':
      return depuis < 450
        ? { rx: -1.3, ry: 0.3, haut: 0.9, large: 1.05, pattes: marche(t, 90, 1.8), gauche: onde(t, 120), droit: -onde(t, 120) }
        : { rx: -1.3, haut: 0.92, large: 1.3, pattes: marche(t, 90, 1.8) }
    case 'attente':
      // Il salue, puis fait un petit bond pour qu'on le voie.
      return {
        ...(depuis % 4200 > 3000 ? sauter(depuis % 4200 - 3000, 600, 1.8) : { haut: 1 + 0.02 * onde(t, 1600) }),
        rx: 1,
        droit: 2.8 + 1.3 * onde(t, 520),
        yeux: 1.15,
      }
    case 'fini':
      // Une petite danse, puis il redevient tranquille, content.
      return depuis < 3200
        ? { ...sauter(depuis, 540, 2), dx: 1.1 * onde(depuis, 1080), sourit: true, gauche: 1.4 + 1.6 * onde(depuis, 540), droit: 1.4 - 1.6 * onde(depuis, 540) }
        : { ...repos(t), sourit: true }
    case 'dodo':
      return { haut: 0.84 + 0.035 * onde(t, 4200), large: 1.05 - 0.012 * onde(t, 4200), yeux: 0, gauche: -0.8, droit: -0.8 }
    case 'travail':
      switch (geste) {
        case 'pense':
          // Il fait les cent pas, une patte après l'autre.
          return {
            dx: 1.2 * onde(t, 5200),
            rx: 1.1 * Math.sign(Math.cos((t / 5200) * 2 * Math.PI)),
            ry: -0.6,
            pattes: marche(t, 420, 1),
            haut: 1 + 0.03 * bond(t, 210),
            droit: 1.4,
          }
        case 'cherche':
          return { rx: 1.4 * onde(t, 2400), ry: 0.4, droit: 1 + 0.6 * onde(t, 2400), dx: 0.5 * onde(t, 2400), yeux: 1.1 }
        case 'ecrit':
          return { rx: 0.9 * onde(t, 1500), ry: 1.1, gauche: -1 - 1.1 * bond(t, 220), droit: -1 - 1.1 * bond(t + 110, 220), haut: 1 - 0.025 * bond(t, 220) }
        case 'commande':
          return { rx: 1.2, ry: -0.4, gauche: -1 - 1.1 * bond(t, 180), droit: -1 - 1.1 * bond(t + 90, 180), haut: 1 + 0.02 * onde(t, 900) }
      }
  }
}

/** À fond : il court partout, saute et tape des quatre bras. */
function dechaine(geste: Geste, t: number): Partial<Allure> {
  const fonce = { yeux: 1.1, haut: 1 + 0.07 * bond(t, 120), large: 1 + 0.03 * onde(t, 120) }

  switch (geste) {
    case 'pense':
      return { ...fonce, dx: 0.8 + 3 * onde(t, 2400), rx: 1.4 * Math.sign(Math.cos((t / 2400) * 2 * Math.PI)), gauche: 2.4 * onde(t, 220), droit: -2.4 * onde(t, 220), pattes: marche(t, 200, 2) }
    case 'cherche':
      return { ...fonce, dx: 0.8 + 2.4 * onde(t, 1500), rx: 1.5 * onde(t, 750), ry: 0.5 * onde(t, 500), gauche: 2 * onde(t, 260), droit: 1.5 + 1.4 * onde(t, 380), pattes: marche(t, 200, 1.8) }
    case 'ecrit':
    case 'commande':
      return { ...fonce, ...sauter(t, 1100, 2), dx: 0.35 * onde(t, 130), rx: 0.9 * onde(t, 620), ry: 1, gauche: 0.6 + 2.6 * onde(t, 190), droit: 0.6 - 2.6 * onde(t, 190) }
  }
}

/** La peau chauffée, entre l'orange et le rouge vif. */
const braise = (t: number) => {
  const p = Math.round(6 * bond(t, 900)) / 6
  const melange = (a: number, b: number) => Math.round(a + (b - a) * p)

  return `rgb(${melange(232, 255)},${melange(96, 62)},${melange(58, 30)})`
}

/** Derrière lui : une lueur et une crinière de feu. */
function brasier(t: number, a: Allure): Pixel[] {
  const langues = [2.6, 4.7, 6.8, 8.9, 11, 13.1, 15.2].map((x, i) => {
    const coeur = 1 - Math.abs(i - 3) / 4

    return { x: x + a.dx, h: 4 + 5.4 * coeur + 1.9 * onde(t + i * 370, 620 + i * 70) }
  })
  const pied = 7 + a.dy

  return [
    // Trois bandes croisées : une lueur arrondie plutôt qu'un carré.
    [1 + a.dx, 7 + a.dy, 18, 5, 'rgba(255,120,40,0.16)'],
    [2.2 + a.dx, 4.5 + a.dy, 15.6, 9, 'rgba(255,120,40,0.16)'],
    [4 + a.dx, 2.5 + a.dy, 12, 12.5, 'rgba(255,120,40,0.16)'],
    ...langues.map(({ x, h }): Pixel => [x, pied - h, 2.3, h, '#f2542d']),
    ...langues.map(({ x, h }): Pixel => [x + 0.35, pied - h * 0.78, 1.6, h * 0.78, '#ff9a2e']),
    ...langues.map(({ x, h }): Pixel => [x + 0.7, pied - h * 0.5, 0.9, h * 0.5, '#ffe066']),
  ]
}

/** Devant lui : les sourcils froncés et la deuxième paire de bras. */
const colere = (t: number, a: Allure, peau: string): Pixel[] => [
  [2, 10.9 + a.gauche * 0.8, 2.1, 1.7, peau],
  [15.9, 10.9 + a.droit * 0.8, 2.1, 1.7, peau],
  ...([[5.3, 5.9, 1.5], [6.7, 6.5, 1.7], [13.2, 5.9, 1.5], [11.6, 6.5, 1.7]] as const).map(([x, y, l]): Pixel => [x + a.rx, y + a.ry * 0.6, l, 0.85, NOIR]),
]

/** Ce qui gicle : la vapeur de chaque côté, des étincelles, et les touches du clavier. */
function eclats(geste: Geste, t: number, a: Allure): Pixel[] {
  const vapeur = [0, 1, 2, 3].map((i): Pixel => {
    const p = ((t + i * 240) % 960) / 960
    const c = 1 + 1.5 * p
    const x = i % 2 === 0 ? 2.4 - 3.4 * p - c : 17.6 + 3.4 * p

    return [x + a.dx, 5.6 - 3.2 * p + a.dy, c, c * (1 - 0.5 * p), `rgba(235,240,248,${(0.9 * (1 - p)).toFixed(1)})`]
  })
  const etincelles = [0, 1, 2, 3, 4].map((i): Pixel => {
    const p = ((t + i * 310) % 1550) / 1550

    return [3 + i * 3.3 + onde(t + i * 400, 700), 2.5 - 8 * p, 0.7 * (1 - 0.6 * p), 0.7 * (1 - 0.6 * p), '#ffd84d']
  })
  const touches =
    geste === 'ecrit' || geste === 'commande'
      ? [0, 1, 2, 3].map((i): Pixel => {
          const p = ((t + i * 330) % 1320) / 1320
          const sens = i % 2 === 0 ? -1 : 1

          return [9.4 + sens * (3 + (4 + i) * p), 13.6 - 22 * p * (1 - p), 1.4, 0.9, i === 1 ? '#ffd84d' : BLANC]
        })
      : []

  return [...vapeur, ...etincelles, ...touches]
}

const PETIT_CLAVIER = (t: number): Pixel[] => [
  [3, 14.1, 14, 1.9, '#4b5462'],
  ...[3.7, 5.9, 8.1, 10.3, 12.5, 14.7].map((x, i): Pixel => [x, 14.5, 1.6, 0.9, Math.floor(t / 130) % 6 === (i * 5) % 6 ? BLANC : '#9aa4b5']),
]

const RANGEES = [
  { y: 13.3, x: 2.6, n: 10 },
  { y: 14.15, x: 3, n: 9 },
] as const
const TOUCHE = 1.5
/** L'ordre, sans motif visible, dans lequel chaque main tape. */
const FRAPPE = [2, 0, 3, 1, 4, 1, 0, 3, 2, 4, 0, 2] as const

/** Un vrai petit clavier : deux rangées de touches, la barre d'espace, et ses mains qui tapent dessus. */
function clavier(t: number, peau: string): Pixel[] {
  const mains = [0, 1].map(m => {
    const coup = Math.floor((t + m * 90) / 180)
    const doigt = FRAPPE[(coup * (m + 1) + m * 5) % FRAPPE.length] ?? 0
    const rangee = (coup + m) % 3 === 0 ? 1 : 0

    return { rangee, touche: doigt + m * 5 - (rangee === 1 && m === 1 ? 1 : 0), appui: bond(t + m * 90, 180) }
  })
  const touches = RANGEES.flatMap(({ y, x, n }, r) =>
    Array.from({ length: n }, (_, i): Pixel => {
      const estTapee = mains.some(m => m.rangee === r && m.touche === i && m.appui > 0.5)

      return [x + i * TOUCHE, y + (estTapee ? 0.12 : 0), 1.25, 0.65, estTapee ? '#9fe0ff' : r === 0 && i === 9 ? '#e07a5f' : '#dfe4ec']
    }),
  )

  return [
    [1.9, 12.95, 16.2, 3.05, '#2a2f3a'],
    [1.9, 12.95, 16.2, 0.2, '#6a7486'],
    ...touches,
    [3, 15, 1.9, 0.6, '#aab3c2'],
    [5.2, 15, 9.4, 0.6, '#dfe4ec'],
    [14.9, 15, 1.9, 0.6, '#aab3c2'],
    ...mains.map(({ rangee, touche, appui }): Pixel => {
      const r = RANGEES[rangee] ?? RANGEES[0]

      return [r.x + touche * TOUCHE - 0.3, r.y - 1.5 + 0.7 * appui, 1.8, 1.3, peau]
    }),
  ]
}

/** Ce qu'il tient, ou ce qui flotte autour de lui. */
function objets(pose: Pose, geste: Geste, t: number, depuis: number, a: Allure, peau: string, estPetit: boolean): Pixel[] {
  if (estGadget(pose)) {
    return objetsGadget(pose, depuis, a, peau)
  }
  const CLAVIER = () => (estPetit ? PETIT_CLAVIER(t) : clavier(t, peau))

  if (pose === 'lecture' || (pose === 'travail' && geste === 'cherche')) {
    const x = 16.6 + a.dx
    const y = 5.4 - a.droit

    return [[x + 0.4, y, 2.6, 0.6, '#f3d08a'], [x + 0.4, y + 3, 2.6, 0.6, '#f3d08a'], [x, y + 0.4, 0.6, 2.8, '#f3d08a'], [x + 2.8, y + 0.4, 0.6, 2.8, '#f3d08a'], [x + 0.6, y + 0.6, 2.2, 2.4, '#bfe6ff'], [x + 0.9, y + 0.9, 0.7, 0.7, BLANC], [x + 0.6, y + 3.6, 0.9, 1.4, '#8a5a3c']]
  }

  if (pose === 'sonne') {
    // Des étoiles tournent autour de sa tête.
    return [0, 1, 2].flatMap((i): Pixel[] => {
      const angle = t / 260 + (i * 2 * Math.PI) / 3
      const x = 10 + 8 * Math.cos(angle)
      const y = 2.6 + 1.6 * Math.sin(angle)

      return [[x - 0.9, y - 0.3, 1.8, 0.6, '#ffd84d'], [x - 0.3, y - 0.9, 0.6, 1.8, '#ffd84d']]
    })
  }

  if (pose === 'ballon') {
    // Un seul gros ballon, dont la ficelle arrive dans sa main levée.
    const main = 16.9 + a.dx
    const x = main - 2.7 + 0.5 * onde(t, 2100)
    const y = -7.6 + 0.25 * onde(t, 1300)
    const rouge = '#e5484d'

    return [
      [main - 0.15, y + 6.2, 0.3, 6.6 - y - 6.2, GRIS],
      [x, y + 1.3, 5.4, 3.2, rouge],
      [x + 0.8, y + 0.4, 3.8, 5, rouge],
      [x + 1.7, y, 2, 5.8, rouge],
      [main - 0.5, y + 5.7, 1, 0.6, '#b8323a'],
      [x + 1.1, y + 1.3, 0.9, 1.3, '#ffc9cb'],
    ]
  }

  if (pose === 'caresse') {
    // Des cœurs montent.
    return [0, 1].flatMap((i): Pixel[] => {
      const p = ((depuis + i * 800) % 1600) / 1600
      const x = 15 + 3 * i + 0.6 * onde(depuis + i * 500, 1500)
      const y = 3.5 - 5 * p
      const c = '#ff7a9c'

      return p > 0.9 ? [] : [[x, y, 0.9, 0.9, c], [x + 1.3, y, 0.9, 0.9, c], [x, y + 0.6, 2.2, 0.8, c], [x + 0.6, y + 1.3, 1, 0.8, c]]
    })
  }

  if (pose === 'parachute') {
    const toile = ['#e4572e', '#fff3e0', '#e4572e', '#fff3e0', '#e4572e'] as const
    const x = a.dx

    return [
      ...toile.map((c, i): Pixel => [-1 + i * 4.4 + x, -7.6 + (i === 0 || i === 4 ? 0.9 : 0), 4.4, i === 0 || i === 4 ? 2.1 : 3, c]),
      [3.4 + x, -8.8, 13.2, 1.3, '#e4572e'],
      [2.2 + x, -5, 0.3, 11, GRIS],
      [17.5 + x, -5, 0.3, 11, GRIS],
      [6.5 + x, -4.8, 0.25, 9.8, GRIS],
      [13.3 + x, -4.8, 0.25, 9.8, GRIS],
    ]
  }

  if (pose === 'course' || (pose === 'eclair' && depuis < 450)) {
    // La poussière qu'il laisse derrière lui.
    return [0, 1, 2].map((i): Pixel => {
      const p = ((t + i * 130) % 390) / 390

      return [18 + 7 * p, 14.6 - 2.4 * p, 1.5 * (1 - p), 1.4 * (1 - p), GRIS]
    })
  }

  if (pose === 'eclair') {
    return [6, 8.5, 11].map((y, i): Pixel => [19, y, 12 - 3 * i, 0.5, '#f3b79f'])
  }

  if (pose === 'fusee') {
    const f = 1.5 * bond(t, 110)

    return [[3, 6.5, 1.4, 5, '#8b97a8'], [15.6, 6.5, 1.4, 5, '#8b97a8'], [3, 11.5, 1.4, 2.4 + f, '#ff9a2e'], [15.6, 11.5, 1.4, 2.4 + f, '#ff9a2e'], [3.4, 11.5, 0.6, 1.4 + f, '#ffe680'], [16, 11.5, 0.6, 1.4 + f, '#ffe680']]
  }

  if (pose === 'travail' && geste === 'pense') {
    return ([[15.4, 3, 0.9], [16.9, 1.5, 1.2], [18.4, -0.5, 1.6]] as const)
      .filter((_, i) => t % 2200 > 380 * (i + 1))
      .map(([x, y, c], i): Pixel => [x + a.dx, y + 0.25 * onde(t + i * 300, 1400), c, c, GRIS])
  }

  if (pose === 'travail' && geste === 'ecrit') {
    return CLAVIER()
  }

  if (pose === 'travail') {
    // Une petite invite de commande, avec son curseur.
    const c = '#7de0a0'

    return [...CLAVIER(), [16.4, 0, 0.8, 0.8, c], [17.2, 0.8, 0.8, 0.8, c], [16.4, 1.6, 0.8, 0.8, c], ...(t % 900 < 500 ? [[18.4, 1.7, 1.5, 0.7, c] as Pixel] : [])]
  }

  if (pose === 'attente') {
    const y = 0.4 + 0.4 * onde(t, 900)

    return [[1.6, y, 1.2, 2.8, ORANGE], [1.6, y + 3.4, 1.2, 1.1, ORANGE]]
  }

  if (pose === 'fini' && depuis < 2600) {
    const p = depuis / 2600

    return Array.from({ length: 12 }, (_, i): Pixel => {
      const angle = (i / 12) * 2 * Math.PI
      const taille = 0.9 * (1 - p)

      return [10 + Math.cos(angle) * (4 + 7 * Math.sqrt(p)), 5 + Math.sin(angle) * (3 + 4 * Math.sqrt(p)) + 5 * p * p, taille, taille, FETE[i % FETE.length] ?? BLANC]
    }).filter(([, y, , h]) => y + h < 16)
  }

  if (pose === 'dodo') {
    return [0, 1, 2].flatMap((i): Pixel[] => {
      const p = ((t + i * 1500) % 4500) / 4500
      const c = 0.8 + 1.1 * p
      const x = 14.5 + 3.4 * p + 0.5 * onde(t + i * 700, 2200)
      const y = 4.5 - 6 * p

      // Un Z en trois traits.
      return p > 0.92 ? [] : [[x, y, c, 0.35, GRIS], [x + c * 0.35, y + c * 0.42, c * 0.35, 0.35, GRIS], [x, y + c * 0.84, c, 0.35, GRIS]]
    })
  }

  return []
}

/** La vitesse de ses gestes au travail, selon l'effort demandé. */
export const ALLURE_EFFORT: Record<Effort, number> = { low: 0.7, medium: 1, high: 1.15, xhigh: 1.35, max: 1.6 }

/** Les objets et les attitudes qui se portent : il enlève d'abord ce qu'il avait à cet endroit-là. */
const A_LA_PLACE: Partial<Record<string, readonly Emplacement[]>> = {
  chantier: ['tete'],
  spa: ['tete', 'yeux'],
  douche: ['tete', 'yeux'],
  disco: ['yeux'],
  'dodo-bonnet': ['tete'],
  'calme-masque': ['yeux'],
  'calme-monocle': ['yeux'],
  'rieur-faux-yeux': ['yeux'],
  'cherche-jumelles': ['yeux'],
  'commande-soude': ['tete', 'yeux'],
}
/** Ses habits, sans ceux que l'objet du moment remplace. */
function sansDoublon(habits: Tenue, pose: Pose, variante: string | undefined, depuis: number, part: number): Tenue {
  const estSorti = estGadget(pose) ? depuis > SORTIR_MS / 2 && depuis < GADGETS[pose].dureeMs - RANGER_MS / 2 : part > 0.5
  const otes = estSorti ? A_LA_PLACE[estGadget(pose) ? pose : (variante ?? '')] : undefined

  return otes === undefined ? habits : (Object.fromEntries(Object.entries(habits).filter(([e]) => !otes.includes(e as Emplacement))) as Tenue)
}

/** Ce qui lui couvre déjà le front : le bandeau du travail passerait en travers. */
const COUVRE_FRONT = new Set(['casquette', 'bonnet', 'couronne', 'beret', 'chef', 'pompier', 'cowboy', 'diplome', 'pirate', 'viking', 'sorciere', 'noel', 'gateau', 'helice', 'oeuf', 'cache', 'masque', 'ski', 'plongee'])

/** Ce qu'il porte au travail : des lunettes de soleil quand c'est tranquille, puis un bandeau, puis des gouttes. Ses propres habits passent d'abord. */
function tenue(effort: Effort, t: number, a: Allure, { tete = '', yeux }: Tenue): Pixel[] {
  if (effort === 'medium') {
    return []
  }

  if (effort === 'low' && yeux !== undefined) {
    return []
  }

  if (effort === 'low') {
    const y = 7.1 + a.ry * 0.5
    const x = a.rx * 0.5

    return [[4.4 + x, y, 11.2, 0.6, NOIR], [5 + x, y, 4, 2.5, NOIR], [11 + x, y, 4, 2.5, NOIR], [5.6 + x, y + 0.5, 1.2, 0.5, REFLET], [11.6 + x, y + 0.5, 1.2, 0.5, REFLET]]
  }
  const flotte = 0.5 * onde(t, 700)
  const estCouvert = COUVRE_FRONT.has(tete) || COUVRE_FRONT.has(yeux ?? '')
  const bandeau: Pixel[] = estCouvert ? [] : [[3.8, 5.5, 12.4, 1.1, '#c8283c'], [16.1, 5.5 + flotte * 0.4, 1.8, 0.7, '#c8283c'], [16.1, 6.4 - flotte * 0.4, 1.4, 0.7, '#a01d30']]

  if (effort === 'high' && !estCouvert) {
    return bandeau
  }
  // Sans bandeau, une première goutte dit déjà qu'il s'applique.
  const gouttes = (effort === 'high' ? [1] : [0, 1, 2]).map((i): Pixel => {
    const p = ((t + i * 430) % 1290) / 1290

    return [i % 2 === 0 ? 2.6 - 2.4 * p : 16.8 + 2.4 * p, 5 - 2 * p + 7 * p * p, 0.7, 1.1 * (1 - 0.5 * p), '#7fd4ff']
  })

  return [...bandeau, ...gouttes]
}

/** Un quart de tour après l'autre, autour du milieu de son corps ; à l'envers, le voyant touche le sol. */
const tourner = (tour: number, [x, y, l, h, c]: Pixel): Pixel => {
  switch (((Math.round(tour) % 4) + 4) % 4) {
    case 1:
      return [18.65 - y - h, x - 1.35, h, l, c]
    case 2:
      return [20 - x - l, 17.3 - y - h, l, h, c]
    case 3:
      return [1.35 + y, 18.65 - x - l, h, l, c]
    default:
      return [x, y, l, h, c]
  }
}

/** Ce qu'on voit à l'instant `t`, en millisecondes ; `depuis` compte depuis le début de la pose. */
export type Vue = {
  pose: Pose
  geste?: Geste
  t: number
  depuis?: number
  /** L'heure vraie, pour les habits et la peau : `t`, lui, accélère et ralentit avec ses gestes. */
  heure?: number
  regard?: { rx: number; ry: number } | undefined
  effort?: Effort
  /** Une clé de `VARIANTES` : une autre façon de vivre cette humeur. */
  variante?: string | undefined
  /** De 0, au repos et les mains vides, à 1, en plein dedans : pour entrer et sortir d'une humeur en douceur. */
  part?: number
  /** Son rôle dans une scène, quand la pose est « scene ». */
  role?: Role | undefined
  /** Ce qui le sépare de l'endroit d'où il est parti, en pixels de sa grille, quand il rentre d'un vol. */
  loin?: { x: number; y: number } | undefined
}
/** `cle` dit de quelle scène il s'agit, et qui il y joue : « petit:tarte ». */
export type Role = { cle?: string; allure: (t: number) => Partial<Allure>; devant?: (t: number, a: Allure) => Pixel[]; derriere?: (t: number, a: Allure) => Pixel[] }

/** À quoi il ressemble ; tout est facultatif. `lampes` donne de vraies couleurs, pas des clés. */
export type Aspect = {
  couleur?: string
  /** Une clé de `FINITIONS` : une peau qui change, à la place de la couleur unie. */
  finition?: string
  tenue?: Tenue
  lampes?: Lampes
  temperament?: Temperament
  /** Claude, le Bidouf, ou un autre. */
  compagnon?: Compagnon
  /** Un tout-petit : de grands yeux, une tétine, et une grosse antenne de la couleur de son état. */
  bebe?: Petit['etat'] | undefined
}

const ETAT_BEBE: Record<Petit['etat'], Etat> = { travail: 'travail', attente: 'attente', souci: 'souci', fini: 'calme', dodo: 'calme' }
const ALLUMEES = allumer(LAMPES_DE_BASE)

export function pixels({ pose, geste = 'pense', t, depuis = t, heure = t, regard, effort = 'medium', variante, part = 1, role, loin = { x: 0, y: 0 } }: Vue, { couleur = CORPS, finition, tenue: portes = {}, lampes = ALLUMEES, temperament = 'normal', compagnon = 'claude', bebe }: Aspect = {}): Pixel[] {
  const estAFond = pose === 'travail' && effort === 'max'
  const autre = varianteDe(variante, pose, geste)
  const voyage = estVoyage(pose) ? voyageDe(pose) : undefined
  const caractere = TEMPERAMENTS[temperament]
  const habits = sansDoublon(portes, pose, autre?.cle, depuis, part)
  const bouge: Allure = { ...CALME, ...entrer(pose === 'scene' ? role?.allure(depuis) : autre !== undefined ? autre.allure(t, depuis) : estAFond ? dechaine(geste, t) : allure(pose, geste, t, depuis), part), ...regard }
  const { dx, dy, large, haut } = bouge
  // Une attitude a ses objets posés au pixel près : son caractère n'y change que le visage et les bras.
  const a: Allure = { ...bouge, ...caractere.allure?.(pose, bouge, t), ...(autre !== undefined && { dx, dy, large, haut }) }
  // Les autres ont la tête et les mains du Bidouf : habits et objets s'y posent pareil.
  const estBidouf = compagnon !== 'claude'
  const estMaitre = compagnon === 'maitre'
  const forme = compagnon === 'claude' || compagnon === 'bidouf' || compagnon === 'maitre' ? undefined : compagnon
  // Les petits du Cosmonaute ne sont pas des humains.
  const estPousse = forme === 'cosmonaute' && bebe !== undefined
  const estNoirci = estBidouf && pose === 'scene' && role?.cle === SUIE.cle && (role.devant?.(depuis, a).length ?? 0) > 0
  const peau = estAFond ? braise(t) : estNoirci ? SUIE.peau : couleur
  const quelle: Etat = bebe !== undefined ? ETAT_BEBE[bebe] : pose === 'attente' ? 'attente' : pose === 'travail' || pose === 'recu' || pose === 'vol' || pose === 'lecture' ? 'travail' : 'calme'
  const grand = bebe === undefined ? 1 : 1.35
  const clin = a.yeux > 0.3 && a.yeux < 1.25 && (t % 4300 < 130 || (t % 4300 > 260 && t % 4300 < 380 && t % 8600 > 4300))
  // L'antenne est souple : elle suit le corps avec un peu de retard.
  const souple = borner(0.35 * onde(t, 1900) - a.dx * 0.25, -0.9, 0.9)
  const fouet = a.antenne === undefined ? souple : a.antenne + souple * (1 - part)
  const oeil = (x: number): Pixel[] => {
    const cx = x + a.rx
    const cy = 8.3 + a.ry

    if (a.estSonne) {
      return ([[-1, -1], [0.7, -1], [-0.15, -0.15], [-1, 0.7], [0.7, 0.7]] as const).map(([dx, dy]): Pixel => [cx + dx - 0.25, cy + dy, 0.85, 0.85, NOIR])
    }

    if (a.sourit) {
      return [[cx - 1.35, cy, 0.9, 0.9, NOIR], [cx - 0.45, cy - 0.9, 0.9, 0.9, NOIR], [cx + 0.45, cy, 0.9, 0.9, NOIR]]
    }
    const h = clin || a.yeux < 0.3 ? 0.5 : 2.3 * a.yeux * grand
    const l = h < 1 ? 1.7 : 1.25 * Math.max(1, a.yeux * 0.9) * grand

    return [[cx - l / 2, cy - h / 2, l, h, NOIR], ...(a.yeux > 1.25 && !clin ? [[cx - l / 2 + 0.15, cy - h / 2 + 0.3, 0.6, 0.7, BLANC] as Pixel] : [])]
  }
  const antenne: Pixel[] =
    bebe === undefined
      ? [[9.7 + fouet * 0.4, 3, 0.6, 2.1, peau], ...voyant(lampes, quelle, t, 10 + fouet, 2.2)]
      : [[9.4 + fouet * 0.4, 2.8, 1.2, 2.3, peau], ...voyant(lampes, quelle, t, 10 + fouet, 1.5, [2, 1.67])]
  const tientObjet = estGadget(pose)
  // Le Maître n'a que ses yeux : ni sourcils froncés, ni lunettes de soleil.
  const aQueSesYeux = estMaitre && bebe === undefined
  const auTravail = (estAFond ? colere(t, a, peau).slice(estPousse ? 2 : 0) : pose === 'travail' ? tenue(effort, t, a, habits) : []).filter(p => !aQueSesYeux || (p[4] !== NOIR && p[4] !== REFLET))
  const lui = { a, peau, habits, heure, antenne, clin, estBebe: bebe !== undefined, tient: tientObjet || autre !== undefined || pose === 'ballon' || pose === 'parachute' || estAFond, estSerieux: pose === 'travail' || pose === 'vexe' }
  const corps: Pixel[] = estBidouf ? [
    ...(estPousse ? corpsPousse(couleur, lui, t) : forme !== undefined ? corpsCompagnon(forme, { ...lui, estAFond, pose, t }) : estMaitre ? (bebe === undefined ? corpsMaitre({ ...lui, estAFond, pose, t, temperament, effort }) : corpsJoueur(lui)) : corpsBidouf(lui)),
    ...auTravail.map(p => (estAFond ? (p[4] === NOIR ? A_LUI.yeux(p) : p) : (effort === 'low' ? A_LUI.yeux : A_LUI.tete)(p))),
  ] : [
    [4, 5, 12, 8, peau],
    ...porter(habits, ['motif', 'main'], 'devant', heure, a),
    [2, 8.6 - a.gauche, 2.1, 2.1, peau],
    [15.9, 8.6 - a.droit, 2.1, 2.1, peau],
    ...([4.9, 7.1, 11.6, 13.8] as const).map((x, i): Pixel => [x, 12.9, 1.3, 3.1 - (a.pattes[i] ?? 0), peau]),
    ...antenne,
    ...porter(habits, ['pieds', 'dos', 'cou', 'tete'], 'devant', heure, a),
    ...oeil(7),
    ...oeil(13),
    ...porter(habits, ['yeux'], 'devant', heure, a),
    ...(bebe === undefined ? [] : ([[8.5 + a.rx * 0.6, 10.3 + a.ry * 0.5, 3, 1.6, '#6db8ff'], [9.4 + a.rx * 0.6, 11.2 + a.ry * 0.5, 1.2, 1.4, '#e8f4ff']] as Pixel[])),
    ...auTravail,
  ]
  /** Étiré et décalé avec lui. */
  const suivre = ([x, y, l, h, c]: Pixel): Pixel => [10 + (x - 10) * a.large + a.dx, 16 + (y - 16) * a.haut + a.dy, l * a.large, h * a.haut, c]
  const derriere = forme !== undefined && !estPousse ? dosCompagnon(forme, { ...lui, estAFond, pose, t }) : estBidouf ? dosBidouf({ habits, heure, a }) : porter(habits, ['dos', 'cou', 'tete', 'yeux', 'main', 'pieds', 'motif'], 'derriere', heure, a)
  const entier = [...derriere, ...corps].map(p => suivre(a.tour === undefined ? p : tourner(a.tour, p)))
  // La tête en bas, ou caché dans un carton, ses sourcils ne seraient plus au bon endroit.
  const traits = Math.round(a.tour ?? 0) % 4 === 0 && voyage?.corps === undefined ? (caractere.devant?.(pose, t, a, bebe !== undefined || forme === 'cosmonaute') ?? []).filter(p => !aQueSesYeux || aCote(p, a.dx)).map(p => (estBidouf ? auVisage(p) : p)) : []

  // Le Cosmonaute chante sans bouche.
  const estMuet = forme === 'cosmonaute' && pose === 'micro'
  const aSaPlace = (p: readonly Pixel[]): Pixel[] => (estBidouf ? ajuster(autre?.cle ?? (pose === 'scene' ? role?.cle : undefined) ?? pose, estMuet ? p.filter(([, , , , c]) => c !== NOIR) : p) : [...p])
  const dessin: Pixel[] = [
    ...grandir(estAFond ? brasier(t, a) : [], part),
    ...(caractere.derriere?.(pose, t, a) ?? []),
    ...grandir(autre?.derriere?.(t, depuis, a, peau) ?? role?.derriere?.(depuis, a) ?? [], part),
    ...(tientObjet ? derriereGadget(pose, depuis, a) : []),
    ...(voyage?.derriere?.(depuis, a, loin) ?? []),
    ...(voyage?.corps?.(depuis, entier) ?? entier),
    // Un livre ou des lunettes passent devant son visage.
    ...(tientObjet ? traits : []),
    ...aSaPlace(voyage?.devant?.(depuis, a, loin) ?? []),
    ...grandir(aSaPlace(pose === 'scene' ? (estNoirci ? [] : (role?.devant?.(depuis, a) ?? [])) : autre !== undefined ? auSol(autre.devant?.(t, depuis, a, peau) ?? []) : objets(pose, geste, t, depuis, a, estMaitre ? (bebe === undefined ? GANT : CHAIR) : estPousse ? especeDe(couleur).peau : forme !== undefined ? mainDe(forme, peau) : peau, bebe !== undefined)), part),
    ...(tientObjet ? [] : traits),
    ...grandir(estAFond ? eclats(geste, t, a) : [], part),
  ]

  // À fond, il est chauffé au rouge, quelle que soit sa peau.
  return finition === undefined || estAFond ? dessin : peindre(finition, dessin, peau, heure)
}
