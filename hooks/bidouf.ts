import type { Tenue } from '../types'
import type { Allure, Pixel } from './bot'
import { porter } from './cosmetiques'
import { BLANC, borner, NOIR, voile } from './garde-robe/dessin'

/**
 * Le Bidouf : une bouille plus large que haute, de gros yeux qui se touchent presque, des dents qui dépassent et un
 * ventre clair. Il vit les mêmes allures que Claude, dans la même grille. Ses habits et ses objets sont dessinés pour
 * Claude : chacun passe par une de ces fonctions, qui le met au bon endroit sur lui.
 */
const vers =
  (y0: number, y1: number, kx: number, ky: number) =>
  ([x, y, l, h, c]: Pixel): Pixel => [10 + (x - 10) * kx, y1 + (y - y0) * ky, l * kx, h * ky, c]

/** Le sommet de son crâne. */
export const H = 1.6
/** Là où la tête rejoint le corps. */
export const COU = H + 6.7
export const A_LUI = {
  tete: vers(5, H + 0.9, 0.84, 0.9),
  yeux: vers(8.3, H + 2.45, 0.67, 0.86),
  bouche: vers(11, H + 5.1, 0.9, 0.9),
  cou: vers(10.6, COU + 0.1, 0.95, 0.9),
  dos: vers(9, 8.3, 1, 1),
  motif: vers(13, 13.4, 0.94, 0.85),
}
/** Ce qu'on met sur lui : la partie de son corps qui le porte. */
export type Endroit = keyof typeof A_LUI

/** La hauteur, sur lui, d'un point du visage de Claude : le front, les yeux, la bouche, le menton. */
const REPERES = [[5, H + 0.9], [8.3, H + 2.45], [11, H + 5.1], [13, COU]] as const
const hauteur = (y: number) => {
  const i = REPERES.findIndex(([de]) => y < de)
  const [a, b] = i === 0 ? [REPERES[0], [6, H + 1.8] as const] : i < 0 ? [[12, COU - 1] as const, REPERES[3]] : [REPERES[i - 1] ?? REPERES[0], REPERES[i] ?? REPERES[3]]

  return a[1] + ((y - a[0]) * (b[1] - a[1])) / (b[0] - a[0])
}
/** Ce qui couvre tout le visage, ou s'y promène : un masque, des sourcils, une bouche, une larme. */
export const auVisage = ([x, y, l, h, c]: Pixel): Pixel => [10 + (x - 10) * 0.84, hauteur(y + h / 2) - h * 0.42, l * 0.84, h * 0.84, c]

const MILIEU = 7.2
/** Ce qui est devant son visage y va ; ce qui est à côté, au-dessus ou par terre ne bouge pas. */
const surLui = (p: Pixel): Pixel => {
  const [x, y] = [p[0] + p[2] / 2, p[1] + p[3] / 2]

  return Math.abs(x - 10) > MILIEU || y < 0.5 || y > 12.6 ? p : y < 5 ? A_LUI.tete(p) : auVisage(p)
}
const sesTraits = (p: Pixel): Pixel => (p[4] === NOIR ? surLui(p) : p)
/** Ce qui se porte à la bouche monte tout entier. */
const aLaBouche = ([x, y, l, h, c]: Pixel): Pixel => [x, y - 4.3, l, h, c]

const LARME = '#7fd4ff'
const BULLE = 'rgba(160,220,255,0.6)'
const JOUES = 'rgba(255,140,175'
const TOQUE = new Set(['#4a3f78', '#6a5ca6', '#8d80c8', '#f0cf6b'])
const surNez = ([x, y, l, h, c]: Pixel): Pixel => [x, y - 3.2, l, h, c]

/** Les objets, les attitudes et les voyages qui touchent son visage. Les autres vont à tout le monde. */
const PLACES: Readonly<Record<string, (p: Pixel) => Pixel>> = {
  chantier: surLui,
  disco: surLui,
  douche: surLui,
  spa: surLui,
  glace: p => (p[4] === LARME ? surLui(p) : p),
  micro: sesTraits,
  biscuit: aLaBouche,
  piment: p => (p[4].startsWith('rgba') ? p : aLaBouche(p)),
  trompette: aLaBouche,
  tapis: surLui,
  // Les scènes : ce que porte le grand, puis ce que porte le petit.
  'grand:photo': p => (Math.abs(p[0] + p[2] / 2 - 10) > MILIEU ? p : aLaBouche(p)),
  'grand:tarte': p => (p[4] === '#fff6e0' ? surLui(p) : p),
  'grand:bisou': p => (p[4] === '#8fdcff' ? surLui(p) : p),
  'petit:tarte': surLui,
  'petit:diplome': p => (TOQUE.has(p[4]) ? A_LUI.tete(p) : p),
  // Le casque seulement : la terre et le voyant sont au ras du sol.
  taupe: p => (p[1] < 9 ? surLui(p) : p),
  'attente-pipe': aLaBouche,
  'calme-masque': surLui,
  'calme-monocle': surLui,
  'cherche-jumelles': surLui,
  'commande-soude': surLui,
  'dodo-bonnet': ([x, y, l, h, c]) => (c === BULLE ? surNez([x, y, l, h, c]) : [x, y - 1.1, l, h, c]),
  'dodo-bulle': surNez,
  'rieur-faux-yeux': surLui,
  'violent-dynamite': surLui,
}
/** Là, le petit est noir de suie : toute sa peau change, et il garde ses propres yeux. */
export const SUIE = { cle: 'petit:pan', peau: '#3a3431' }
/** Un voile sur tout son corps, de colère, de suie ou de froid, prend sa forme à lui. */
const estVoile = ([x, , l, h, c]: Pixel) => c.startsWith('rgba') && l > 10.5 && l < 14.5 && h > 6.5 && h < 10 && Math.abs(x + l / 2 - 10) < 2.5
const FORME = [[7, H + 0.5, 6, 0.8], [5.9, H + 1.3, 8.2, 1], [5.1, H + 2.3, 9.8, 1.4], [4.4, H + 3.7, 11.2, 2.5], [5.2, H + 6.2, 9.6, 0.8], [4.3, COU + 0.3, 11.4, 5]] as const

/** Un dessin fait pour Claude, mis à sa place sur lui. `cle` est l'objet, l'attitude ou le voyage. */
export const ajuster = (cle: string, dessin: readonly Pixel[]): Pixel[] => {
  const placer = PLACES[cle]

  return dessin.flatMap(p => {
    if (estVoile(p)) {
      const [dx, bas, k] = [p[0] + p[2] / 2 - 10, p[1] + p[3] - 13, p[3] / 8]

      return FORME.map(([x, y, l, h]): Pixel => [x + dx, 13 + bas - (13 - y) * k, l, h * k, p[4]])
    }

    return [p[4].startsWith(JOUES) ? auVisage(p) : placer === undefined ? p : placer(p)]
  })
}

const OMBRE = voile(NOIR, 0.24)
const LUMIERE = voile(BLANC, 0.2)
const VENTRE = voile(BLANC, 0.5)
/** Ses bras pendent ; dès qu'il s'en sert, sa main va là où Claude aurait la sienne. */
const EPAULE = COU + 1
const PENDUE = 12.4
export const mainA = (leve: number, tient: boolean) => {
  const p = tient ? 1 : borner(Math.abs(leve) / 1.2, 0, 1)

  return PENDUE + (8.9 - leve - PENDUE) * p
}

function bras(x: number, main: number, peau: string, estDetaille: boolean): Pixel[] {
  const [haut, bas] = [Math.min(EPAULE, main + 0.9), Math.max(EPAULE + 1.4, main + 0.9)]
  const estADroite = x > 10

  return [
    [x, haut, 2.1, bas - haut, peau],
    [x - 0.3, main, 2.7, 1.8, peau],
    ...(estDetaille ? ([[estADroite ? x : x + 1.8, EPAULE + 0.6, 0.3, Math.max(0, bas - EPAULE - 0.9), OMBRE], [x, main + (main < EPAULE ? 0 : 1.35), 0.6, 0.45, LUMIERE], [x + 1.1, main + (main < EPAULE ? 0 : 1.35), 0.6, 0.45, LUMIERE]] as Pixel[]) : []),
  ]
}

function oeil(x: number, a: Allure, peau: string, clin: boolean, grand: number): Pixel[] {
  const y = H + 2.45
  const g = grand * (a.yeux > 1.25 ? 1.14 : 1)
  const [l, h] = [3.1 * g, 2.5 * g]
  const px = x + a.rx * 0.5
  const py = y + a.ry * 0.55

  if (a.sourit) {
    return [[x - 1.35, y + 0.3, 0.9, 0.8, NOIR], [x - 0.55, y - 0.4, 1.1, 0.8, NOIR], [x + 0.45, y + 0.3, 0.9, 0.8, NOIR]]
  }

  if (clin || a.yeux < 0.3) {
    // Une paupière baissée, et ses cils.
    return [[x - l / 2 + 0.4, y - h / 2 - 0.3, l - 0.8, h + 0.6, LUMIERE], [x - l / 2, y - h / 2, l, h, LUMIERE], [x - l / 2 + 0.2, y + h / 2 - 0.5, l - 0.4, 0.5, voile(NOIR, 0.6)]]
  }
  const blanc: Pixel[] = [[x - l / 2 + 0.4, y - h / 2 - 0.3, l - 0.8, h + 0.6, '#fffaf0'], [x - l / 2, y - h / 2, l, h, '#fffaf0']]

  if (a.estSonne) {
    return [...blanc, ...([[-0.8, -0.8], [0.3, -0.8], [-0.25, -0.25], [-0.8, 0.3], [0.3, 0.3]] as const).map(([dx, dy]): Pixel => [x + dx, y + dy, 0.55, 0.55, NOIR])]
  }
  const ferme = (1 - borner(a.yeux, 0, 1)) * h

  return [
    ...blanc,
    [px - 0.6, py - 0.65, 1.2, 1.3, NOIR],
    [px - 0.45, py - 0.5, 0.45, 0.45, BLANC],
    ...(ferme > 0.3 ? ([[x - l / 2, y - h / 2 - 0.3, l, ferme + 0.3, peau], [x - l / 2, y - h / 2 + ferme - 0.3, l, 0.35, OMBRE]] as Pixel[]) : []),
  ]
}

const Y = H + 4.55
const SOURIRE: readonly Pixel[] = [[5.3, Y - 0.4, 0.7, 0.8, NOIR], [14, Y - 0.4, 0.7, 0.8, NOIR], [5.9, Y, 8.2, 1.15, NOIR], ...[6.3, 8.4, 10.8, 12.8].map((x): Pixel => [x, Y + 0.4, 0.9, 0.8, '#fffaf0'])]
const EN_GRAND: readonly Pixel[] = [
  [5.3, Y - 0.5, 0.7, 0.9, NOIR],
  [14, Y - 0.5, 0.7, 0.9, NOIR],
  [5.9, Y - 0.2, 8.2, 2, NOIR],
  [7.6, Y + 1, 4.8, 0.7, '#d8506e'],
  ...[7.2, 11.9].map((x): Pixel => [x, Y - 0.2, 0.9, 0.7, '#fffaf0']),
  ...[6.2, 12.9].map((x): Pixel => [x, Y + 1, 0.9, 0.8, '#fffaf0']),
]
const PINCEE: readonly Pixel[] = [[6.6, Y + 0.3, 6.8, 0.5, NOIR], [7.4, Y + 0.4, 0.8, 0.7, '#fffaf0'], [11.8, Y + 0.4, 0.8, 0.7, '#fffaf0']]
export const TETINE: readonly Pixel[] = [[8.1, 10.3, 3.8, 2, '#6db8ff'], [9.3, 11.3, 1.4, 1.6, '#e8f4ff']]

export type Silhouette = {
  a: Allure
  peau: string
  habits: Tenue
  /** L'heure vraie, pour ses habits. */
  heure: number
  /** L'antenne et son voyant, dessinés pour Claude. */
  antenne: readonly Pixel[]
  clin: boolean
  /** Un tout-petit : la tête plus grosse, une tétine, et moins de détails, qu'on ne verrait pas. */
  estBebe: boolean
  /** Il se sert de ses mains : elles vont là où les objets de Claude les attendent. */
  tient: boolean
  /** Il s'applique : la bouche pincée. */
  estSerieux: boolean
}

/** La même antenne, plus haute : son voyant monte de `leve`, et la tige s'allonge d'autant, moins ce qu'on `cache`. */
export const allonger = (antenne: readonly Pixel[], leve: number, cache = 0): Pixel[] => antenne.map(A_LUI.tete).map(([x, y, l, h, c], i) => [x, y - leve, l, h + (i === 0 ? Math.max(0, leve - cache) : 0), c])

/** Ce qui passe derrière lui. */
export const dosBidouf = ({ habits, heure, a }: Pick<Silhouette, 'habits' | 'heure' | 'a'>): Pixel[] => [
  ...porter(habits, ['dos'], 'derriere', heure, a).map(A_LUI.dos),
  ...porter(habits, ['cou'], 'derriere', heure, a).map(A_LUI.cou),
  ...porter(habits, ['tete'], 'derriere', heure, a).map(A_LUI.tete),
  ...porter(habits, ['yeux'], 'derriere', heure, a).map(A_LUI.yeux),
  ...porter(habits, ['main', 'pieds', 'motif'], 'derriere', heure, a),
]

/** Son corps, debout, tout habillé. */
export function corpsBidouf({ a, peau, habits, heure, antenne, clin, estBebe, tient, estSerieux }: Silhouette): Pixel[] {
  const gauche = mainA(a.gauche, tient || habits.main !== undefined)
  const droite = mainA(a.droit, tient)
  const pied = (x: number, leve: number): Pixel[] => [
    [x + 0.4, 12.9, 3.1, Math.max(0, 2.4 - leve), peau],
    [x, 14.9 - leve, 4, 1.1, peau],
    ...(estBebe || habits.pieds !== undefined ? [] : [0.3, 1.6, 2.9].map((d): Pixel => [x + d, 15.5 - leve, 0.8, 0.5, LUMIERE])),
  ]
  const bouche = estBebe ? TETINE.map(A_LUI.bouche) : a.sourit || a.yeux > 1.25 ? EN_GRAND : estSerieux || a.yeux < 0.3 || a.estSonne ? PINCEE : SOURIRE
  const grand = estBebe ? 1.12 : 1

  return [
    ...pied(4.7, a.pattes[0] ?? 0),
    ...pied(11.3, a.pattes[3] ?? 0),
    [4.3, COU + 0.3, 11.4, 5, peau],
    [14.9, COU + 1.2, 0.8, 3.9, OMBRE],
    [7.5, COU + 0.8, 5, 4.2, VENTRE],
    [6.8, COU + 1.4, 0.7, 3, VENTRE],
    [12.5, COU + 1.4, 0.7, 3, VENTRE],
    ...porter(habits, ['motif'], 'devant', heure, a).map(A_LUI.motif),
    // Sa main passe devant ce qu'elle tient.
    ...porter(habits, ['main'], 'devant', heure, a),
    ...bras(2, gauche, peau, !estBebe),
    ...bras(15.9, droite, peau, !estBebe),
    ...allonger(antenne, habits.tete === undefined ? 1.8 : 0),
    [7, H + 0.5, 6, 1, peau],
    [5.9, H + 1.3, 8.2, 1.2, peau],
    [5.1, H + 2.3, 9.8, 1.6, peau],
    [4.4, H + 3.7, 11.2, 2.7, peau],
    [5.2, H + 6.2, 9.6, 0.8, peau],
    [14.7, H + 3.9, 0.9, 2.3, OMBRE],
    [5.6, COU, 8.8, 0.45, OMBRE],
    ...porter(habits, ['pieds', 'dos'], 'devant', heure, a),
    ...porter(habits, ['cou'], 'devant', heure, a).map(A_LUI.cou),
    ...oeil(8, a, peau, clin, grand),
    ...oeil(12, a, peau, clin, grand),
    ...porter(habits, ['tete'], 'devant', heure, a).map(A_LUI.tete),
    ...porter(habits, ['yeux'], 'devant', heure, a).map(A_LUI.yeux),
    ...bouche,
  ]
}
