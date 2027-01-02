import type { Compagnon } from '../types'
import { A_LUI, allonger, COU, dosBidouf, H, mainA, type Silhouette, SUIE, TETINE } from './bidouf'
import type { Allure, Pixel, Pose } from './bot'
import { porter } from './cosmetiques'
import { BLANC, borner, doux, NOIR, onde, voile } from './garde-robe/dessin'

/**
 * Les autres compagnons. Chacun a sa silhouette, mais leurs yeux et leurs mains sont là où le Bidouf a les siens : les
 * habits, les objets et les scènes leur vont donc sans rien régler. Ici, seulement ce qui change de l'un à l'autre.
 */
type Forme = {
  /** Derrière tout : des ailes, une queue, un sac. */
  dos?: (t: number, a: Allure) => Pixel[]
  pied: (x: number, leve: number) => Pixel[]
  corps: readonly Pixel[]
  /** Ce qu'un motif remplace, et qu'on ne voit plus sous beaucoup d'habits. */
  details: readonly Pixel[]
  /** La matière de son ventre : fine, ou simple quand il a déjà beaucoup sur lui. */
  matiere?: { fine: readonly Pixel[]; simple: readonly Pixel[] }
  /** Celle de ses bras, de l'épaule jusqu'au bout de la main. */
  bras?: (x: number, haut: number, bas: number, estFin: boolean) => Pixel[]
  finesseSimple?: readonly Pixel[]
  /** La manche, et la main. */
  manche: string
  main: string
  poignet?: (x: number, y: number) => Pixel[]
  tete: readonly Pixel[]
  finesse?: readonly Pixel[]
  /** Ce qu'il enlève pour mettre un chapeau, et de combien il lève son antenne. */
  chapeau?: readonly Pixel[]
  leve?: number
  visage: (a: Allure, estFerme: boolean, grand: number, estSerieux: boolean) => Pixel[]
  /** Devant son visage : son bocal. */
  devant?: readonly Pixel[]
  /** Ce qu'il tient quand ses mains sont libres ; sinon, il le range dans son dos. */
  arme?: { tenue: (gauche: number, droite: number) => Pixel[]; rangee: readonly Pixel[] }
}

/** Remplacé par la couleur choisie. */
const P = 'peau'
const O = voile(NOIR, 0.22)
const L = voile(BLANC, 0.24)
const BOUCHE = '#7c2f33'
const EPAULE = COU + 0.7
/** Des deux côtés à la fois. */
export const deux = (...ps: Pixel[]): Pixel[] => ps.flatMap(([x, y, l, h, c]): Pixel[] => [[x, y, l, h, c], [20 - x - l, y, l, h, c]])

/** Un grand œil : du blanc, un iris qui suit le regard, une lueur. */
export function yeux(a: Allure, estFerme: boolean, g: number, l0: number, h0: number, iris: string, ecart = 2.05, y0 = H + 3): Pixel[] {
  const [l, h] = [l0 * g, h0 * g * (a.yeux > 1.25 ? 1.12 : 1)]
  const y = y0

  return [10 - ecart, 10 + ecart].flatMap((x): Pixel[] => {
    if (a.sourit) {
      return [[x - 1.2, y + 0.2, 0.8, 0.6, NOIR], [x - 0.6, y - 0.3, 1.2, 0.6, NOIR], [x + 0.4, y + 0.2, 0.8, 0.6, NOIR]]
    }

    if (estFerme) {
      return [[x - l / 2, y + 0.3, l, 0.45, voile(NOIR, 0.7)]]
    }

    if (a.estSonne) {
      return ([[-0.8, -0.8], [0.3, -0.8], [-0.25, -0.25], [-0.8, 0.3], [0.3, 0.3]] as const).map(([dx, dy]): Pixel => [x + dx, y + dy, 0.55, 0.55, NOIR])
    }
    const haut = h * borner(a.yeux, 0.4, 1)
    const px = x + a.rx * 0.4 + (x < 10 ? 0.25 : -0.25)
    const py = y + (h - haut) / 2 + a.ry * 0.4

    return [[x - l / 2, y + h / 2 - haut, l, haut, '#fffaf0'], [px - 0.75, py - haut * 0.36, 1.5, haut * 0.76, iris], [px - 0.4, py - haut * 0.24, 0.9, haut * 0.58, NOIR], [px - 0.6, py - haut * 0.3, 0.5, 0.5, BLANC]]
  })
}

/** De simples boutons, ou des points. */
export function boutons(a: Allure, estFerme: boolean, l: number, h: number, ecart: number, y: number): Pixel[] {
  return [10 - ecart, 10 + ecart].flatMap((cx): Pixel[] => {
    const x = cx + a.rx * 0.35

    if (a.sourit) {
      return [[x - 1, y + 0.2, 0.7, 0.6, NOIR], [x - 0.5, y - 0.3, 1, 0.6, NOIR], [x + 0.3, y + 0.2, 0.7, 0.6, NOIR]]
    }

    if (estFerme || a.estSonne) {
      return [[x - 0.8, y + 0.1, 1.6, 0.4, NOIR], ...(a.estSonne ? [[x - 0.2, y - 0.5, 0.4, 1.6, NOIR] as Pixel] : [])]
    }
    const haut = h * borner(a.yeux, 0.5, 1.25)

    return [[x - l / 2, y - haut / 2 + a.ry * 0.3, l, haut, NOIR], ...(l > 1.2 ? [[x - l / 2 + 0.25, y - haut / 2 + 0.3 + a.ry * 0.3, 0.6, 0.6, BLANC] as Pixel] : [])]
  })
}

export const levres = (a: Allure, estSerieux: boolean, y: number, c = BOUCHE): Pixel[] =>
  a.sourit || a.yeux > 1.25 ? [[8.5, y - 0.1, 3, 0.8, c], [9, y + 0.5, 2, 0.35, '#e57a80']] : estSerieux || a.yeux < 0.3 || a.estSonne ? [[9.1, y + 0.1, 1.8, 0.35, c]] : [[8.5, y, 0.6, 0.35, c], [9, y + 0.25, 2, 0.35, c], [10.9, y, 0.6, 0.35, c]]

const CUIR = '#6e4326'
const BOIS = '#b87d45'
const JAUNE = '#ffcf3f'
const MAILLE = 'rgba(48,26,16,0.42)'
const ACIER = '#d3dbe6'

/** Un tricot : un fond sombre, et des mailles en chevrons, décalées d'une colonne à l'autre. `cache` évite ce qu'on ne verrait pas. */
const tricot = (fond: readonly Pixel[], x0: number, y0: number, colonnes: number, rangs: number, cache: (x: number, y: number) => boolean): Pixel[] => [
  ...fond.map(([x, y, l, h]): Pixel => [x, y, l, h, MAILLE]),
  ...Array.from({ length: colonnes * rangs }, (_, n): Pixel => {
    const [i, r] = [n % colonnes, Math.floor(n / colonnes)]

    return [x0 + i * 1.5, y0 + r * 1.05 + (i % 2) * 0.5, 1.25, 0.72, P]
  }).filter(([x, y]) => !cache(x + 0.6, y + 0.35)),
]
/** Le même, en quelques traits : des rangs et des colonnes. */
const quadrillage = (x: number, y: number, l: number, h: number): Pixel[] => [
  ...Array.from({ length: Math.round(h / 1.35) }, (_, i): Pixel => [x, y + 0.7 + i * 1.3, l, 0.3, MAILLE]),
  ...Array.from({ length: Math.round(l / 2) - 1 }, (_, i): Pixel => [x + ((i + 1) * l) / Math.round(l / 2) - 0.1, y, 0.2, h, MAILLE]),
]
/** Deux colonnes de mailles, décalées : pour un bras ou une jambe. */
const torsade = (x: number, haut: number, bas: number, l: number, estFin = true): Pixel[] => {
  const rangs = Math.max(0, Math.floor((bas - haut - 0.3) / 1.15))

  return Array.from({ length: rangs }, (_, i) => haut + 0.6 + i * 1.15).flatMap((y): Pixel[] => (estFin ? [[x, y, l / 2, 0.35, MAILLE], [x + l / 2, y + 0.5, l / 2, 0.35, MAILLE]] : [[x, y, l, 0.35, MAILLE]]))
}
const CRANE: readonly Pixel[] = [[7.2, H - 0.1, 5.6, 0.9, P], [5.7, H + 0.5, 8.6, 1, P], [4.7, H + 1.3, 10.6, 1.3, P], [4.1, H + 2.4, 11.8, 3, P], [4.7, H + 5.2, 10.6, 1, P], [5.8, H + 6.1, 8.4, 0.8, P]]
const sandale = (chair: string) => (x: number, leve: number): Pixel[] => [[x + 0.5, 12.8, 2.8, Math.max(0, 2.6 - leve), chair], [x + 0.5, 14.2 - leve, 2.8, 0.4, CUIR], [x, 15.2 - leve, 3.9, 0.8, BOIS]]

const HALE = '#e8a673'
const VERRE = 'rgba(190,232,252,0.8)'

export const FORMES: Readonly<Record<Exclude<Compagnon, 'claude' | 'bidouf' | 'maitre'>, Forme>> = {
  // Un petit bonhomme tricoté, cousu sur le crâne, avec une fermeture éclair sur le ventre.
  sac: {
    pied: (x, leve) => [[x + 0.3, 12.8, 3.3, Math.max(0, 2.4 - leve), P], [x, 14.5 - leve, 3.9, 1.5, P], ...torsade(x + 0.3, 12.9, 14.5 - leve, 3.3), [x, 14.9 - leve, 1.95, 0.35, MAILLE], [x + 1.95, 15.4 - leve, 1.95, 0.35, MAILLE]],
    bras: (x, haut, bas, estFin) => torsade(x, haut, bas, 2.3, estFin),
    corps: [[5, COU, 10, 5.1, P], [4.5, 9.6, 11, 3, P]],
    matiere: { fine: tricot([[5, COU + 0.3, 10, 4.8, P]], 5.1, COU + 0.5, 7, 4, x => Math.abs(x - 10) < 1), simple: quadrillage(5, COU + 0.3, 10, 4.8) },
    details: [
      // Du menton jusqu'en bas du ventre : le ruban, les dents, le curseur et sa languette.
      [8.8, COU + 0.1, 2.4, 5.2, '#3b291d'],
      ...[9.6, 10.25, 10.9, 11.55, 12.2, 12.85].map((y, i): Pixel => [i % 2 === 0 ? 9.2 : 9.7, y, 1.1, 0.38, ACIER]),
      [9.1, 8.6, 1.8, 0.9, '#eef3fa'],
      [9.65, 9.4, 0.7, 1.5, '#eef3fa'],
      [9.1, 9.3, 1.8, 0.25, '#8b93a3'],
      [10.2, 9.55, 0.2, 1.35, '#8b93a3'],
    ],
    manche: P,
    main: P,
    leve: 2,
    tete: CRANE,
    // Les mailles évitent ses yeux et sa bouche, et s'arrêtent au bord de sa tête ronde.
    finesseSimple: [...quadrillage(4.9, H + 0.9, 10.2, 5.4), ...[H + 0.4, H + 1.3].map((y): Pixel => [9.4, y, 1.2, 0.3, '#4a2c1a'])],
    finesse: [...tricot(CRANE, 4.3, H + 0.3, 8, 6, (x, y) => Math.abs(Math.abs(x - 10) - 2.5) < 0.8 && Math.abs(y - H - 3.3) < 0.9 || Math.abs(x - 10) > (y < H + 1.2 ? 3.4 : y < H + 2.3 || y > H + 6 ? 4.4 : 5.4)), [9.85, H - 0.1, 0.3, 2.2, '#4a2c1a'], [9.4, H + 0.4, 1.2, 0.3, '#4a2c1a'], [9.4, H + 1.3, 1.2, 0.3, '#4a2c1a']],
    visage: (a, estFerme, grand, estSerieux) => [...boutons(a, estFerme, 2 * grand, 2.3 * grand, 2.5, H + 3.3), ...levres(a, estSerieux, H + 5.3, '#3d2113'), ...deux([5.1, H + 4.7, 1.4, 0.7, 'rgba(255,140,120,0.45)'])],
  },
  guerrier: {
    pied: sandale(HALE),
    corps: [[4.9, COU, 10.2, 3, HALE], [5.1, 11.5, 9.8, 2.2, CUIR], [4.9, 10.8, 10.2, 1.1, '#d8342f']],
    details: [...deux([6.3, 9.9, 2.6, 0.35, O]), [8.9, 10.6, 2.2, 1.5, JAUNE], [9.5, 11, 1, 0.7, '#d8342f'], [9.7, 12.3, 0.5, 1.4, O]],
    manche: HALE,
    main: HALE,
    poignet: (x, y) => [[x - 0.1, y - 1, 2.6, 1.1, '#5a3520'], ...[0, 1.9].map((d): Pixel => [x + d, y - 1.4, 0.5, 0.5, '#f0e4cf'])],
    tete: [...deux([3.7, H + 3.4, 1.2, 1.5, HALE]), [4.5, H + 1.3, 11, 4.9, HALE], [5.4, H + 6, 9.2, 0.9, HALE], [4.3, H - 0.2, 11.4, 2.2, P], ...deux([4.3, H + 1.8, 1.1, 1.7, P])],
    finesse: [...[6.4, 8.6, 11, 13.2].map((x): Pixel => [x, H + 0.3, 0.4, 1.5, O]), ...deux([4.9, H + 4.8, 1.4, 0.7, 'rgba(255,120,90,0.35)'])],
    chapeau: [[4.3, H - 1.5, 11.4, 1.5, P], [4.8, H - 1.5, 10.4, 0.5, L]],
    leve: 3.3,
    visage: (a, estFerme, grand, estSerieux) => [
      ...yeux(a, estFerme, grand, 2.3, 2.5, '#7a4a2a', 2.4, H + 3.5),
      ...(a.sourit ? [] : deux([6.3, H + 1.85, 2.6, 0.55, P], [6.3, H + 1.85, 2.6, 0.55, O])),
      [9.2, H + 4.1, 1.6, 0.8, '#d98d5c'],
      ...levres(a, estSerieux, H + 5.9),
      [7.6, H + 4.8, 4.8, 1, P],
      ...deux([7.1, H + 5.2, 1.3, 0.9, P]),
      [9.85, H + 4.8, 0.3, 0.9, O],
    ],
    arme: {
      tenue: (_, d) => [[16.5, d - 5.6, 1.6, 5.5, ACIER], [17, d - 6.2, 0.7, 0.7, ACIER], [17.6, d - 5.6, 0.5, 5.5, '#9aa6b8'], [16.9, d - 5.2, 0.3, 4.8, BLANC], [15.5, d - 0.5, 3.6, 0.7, '#8b93a3'], [16.8, d + 1.5, 1, 1, '#8b93a3'], [16.1, d + 0.2, 2.3, 1.4, HALE]],
      rangee: [[15.9, 5.4, 0.8, 1.8, CUIR], [15.7, 4.7, 1.2, 0.9, '#8b93a3'], [14.8, 7.1, 3, 0.7, '#8b93a3'], [15.6, 7.7, 1.5, 3.5, ACIER]],
    },
  },
  cosmonaute: {
    dos: () => [[3, 8.9, 14, 4, '#8a94a8'], [4.4, H - 0.2, 11.2, 7.4, 'rgba(150,205,235,0.24)']],
    pied: (x, leve) => [[x + 0.3, 12.8, 3.3, Math.max(0, 2 - leve), P], [x, 14.3 - leve, 4, 1.7, '#ff8a3c'], [x, 15.5 - leve, 4, 0.5, '#c9601f']],
    corps: [[4.8, COU, 10.4, 5.1, P], [4.4, 9.6, 11.2, 3, P]],
    details: [[6.9, 9.9, 6.2, 2.7, '#b9c4d6'], [7.4, 10.3, 1.3, 1, '#e0443c'], [9.35, 10.3, 1.3, 1, JAUNE], [11.3, 10.3, 1.3, 1, '#45b86a'], [7.4, 11.8, 5.2, 0.4, '#5c6a82'], [14.5, 9.8, 0.8, 2.8, O]],
    manche: P,
    main: '#ff8a3c',
    tete: [...deux([5, H + 3.3, 1, 1.4, '#f4c49c']), [6.8, H + 1, 6.4, 0.9, '#f4c49c'], [5.7, H + 1.7, 8.6, 4.5, '#f4c49c'], [6.5, H + 6, 7, 0.9, '#f4c49c']],
    finesse: [[7.4, H + 1.4, 3, 0.5, 'rgba(255,255,255,0.45)']],
    leve: 3.6,
    // Pas de bouche : un gros nez, et ses yeux disent le reste.
    visage: (a, estFerme, grand) => [...boutons(a, estFerme, 0.9 * grand, 1.2 * grand, 2.9, H + 3), [8.4, H + 3.1, 3.2, 2.1, '#ee8f74'], [9, H + 2.8, 2, 2.7, '#ee8f74'], [8.9, H + 3.3, 0.8, 0.6, '#ffd0be']],
    devant: [
      [6.5, H - 1.1, 7, 0.55, VERRE],
      ...deux([4.7, H - 0.7, 1.9, 0.55, VERRE], [3.7, H - 0.2, 1.1, 1.3, VERRE], [3.3, H + 1, 0.6, 4.6, VERRE], [3.8, H + 5.5, 0.9, 1.2, VERRE]),
      [4.6, H + 0.9, 0.6, 2.2, 'rgba(255,255,255,0.8)'],
      [5.3, H + 0.2, 1.4, 0.55, 'rgba(255,255,255,0.8)'],
      [14.6, H + 4.4, 0.5, 1, 'rgba(255,255,255,0.6)'],
      [4.4, COU - 0.3, 11.2, 0.9, '#c5cedd'],
      [4.4, COU + 0.3, 11.2, 0.4, '#ff8a3c'],
    ],
  },
}
export type AFormer = keyof typeof FORMES

/** Rouge, vert, bleu : d'un `#rrggbb`, ou d'un `rgb(…)` comme celui de sa colère. */
const teintes = (c: string) => (c.startsWith('#') ? [1, 3, 5].map(i => Number.parseInt(c.slice(i, i + 2), 16)) : (c.match(/\d+/g) ?? []).slice(0, 3).map(Number))
/** Mélange une couleur pleine vers une autre ; les voiles restent comme ils sont. */
export const vers = (c: string, but: string, k: number) => {
  const fin = teintes(but)

  return c.startsWith('#') ? `#${teintes(c).map((v, i) => Math.round(v * (1 - k) + (fin[i] ?? v) * k).toString(16).padStart(2, '0')).join('')}` : c
}

type Vif = Silhouette & { estAFond: boolean; pose: Pose; t: number }
/** Ses mains sont libres : il peut tenir ce qui est à lui. */
const estLibre = ({ tient, habits, pose, estBebe }: Vif) => !tient && !estBebe && habits.main === undefined && pose !== 'travail' && pose !== 'dodo' && pose !== 'lecture' && pose !== 'scene'

const estSobre = ({ habits, estAFond, estBebe }: Vif) => estBebe || estAFond || Object.values(habits).filter(v => v !== undefined).length > 2
/** La couleur choisie, et ce que la suie ou la colère font à tout le reste. */
const teindre = (dessin: readonly Pixel[], { peau, estAFond }: Pick<Vif, 'peau' | 'estAFond'>): Pixel[] => dessin.map(([x, y, l, h, c]) => [x, y, l, h, c === P ? peau : peau === SUIE.peau ? vers(c, peau, 0.82) : estAFond ? vers(c, peau, 0.55) : c])

/** Ce qui passe derrière lui. */
export function dosCompagnon(cle: AFormer, lui: Vif): Pixel[] {
  const { dos, arme } = FORMES[cle]

  return [...teindre([...(lui.habits.dos === undefined ? (dos?.(lui.t, lui.a) ?? []) : []), ...(arme !== undefined && !lui.estBebe && lui.habits.dos === undefined && !estLibre(lui) ? arme.rangee : [])], lui), ...dosBidouf(lui)]
}

/** Son corps, debout, tout habillé. */
export function corpsCompagnon(cle: AFormer, lui: Vif): Pixel[] {
  const { a, habits, heure, antenne, clin, estBebe, tient, estSerieux, pose, t } = lui
  const f = FORMES[cle]
  const sobre = estSobre(lui)
  const libre = estLibre(lui)
  // Beaucoup de choses à montrer à la fois : sa matière se fait plus simple, sans disparaître.
  const estFin = !tient && pose !== 'travail' && Object.values(habits).every(v => v === undefined)
  const main = (leve: number, sert: boolean) => mainA(sert ? leve : Math.max(0, leve), sert)
  const gauche = main(a.gauche, tient || habits.main !== undefined)
  const droite = main(a.droit, tient)
  const bras = (x0: number, y: number): Pixel[] => {
    const x = x0 + (x0 < 10 ? 0.7 : -0.7) * doux(y, 10.6, 12.4)
    const [haut, bas] = [Math.min(EPAULE, y + 0.9), Math.max(EPAULE + 1.5, y + 0.9)]

    return [[x + 0.1, haut, 2.1, bas - haut, f.manche], [x0 < 10 ? x + 1.9 : x + 0.1, EPAULE + 0.5, 0.3, Math.max(0, bas - EPAULE - 0.8), O], [x, y, 2.4, 1.7, f.main], ...(f.bras?.(x, haut, Math.max(bas, y + 1.7), estFin) ?? []), ...(f.poignet?.(x, y) ?? [])]
  }
  const chapeau = habits.tete === undefined && Math.round(a.tour ?? 0) % 4 !== 2 ? f.chapeau : undefined
  const leve = habits.tete !== undefined || (f.chapeau !== undefined && chapeau === undefined) ? 0 : (f.leve ?? 0)
  const estFerme = clin || a.yeux < 0.3

  return [
    ...teindre([...f.pied(5, a.pattes[0] ?? 0), ...f.pied(11.1, a.pattes[3] ?? 0), ...f.corps, ...(f.matiere?.[estFin ? 'fine' : 'simple'] ?? []), ...(habits.motif !== undefined || (sobre && !estBebe) ? [] : f.details)], lui),
    ...porter(habits, ['motif'], 'devant', heure, a).map(A_LUI.motif),
    // Sa main passe devant ce qu'elle tient.
    ...porter(habits, ['main'], 'devant', heure, a),
    ...teindre([...bras(2.1, gauche), ...bras(15.5, droite)], lui),
    // Sur le bocal, la tige s'arrête au verre ; sinon, elle descend jusqu'à sa tête.
    ...(cle === 'cosmonaute' ? allonger(antenne, leve, 1.5).map(([x, y, l, h, teinte], i): Pixel => [x, y, l, h, i === 0 ? '#8a94a8' : teinte]) : allonger(antenne, leve)),
    ...teindre([...f.tete, ...((sobre || tient ? f.finesseSimple : undefined) ?? f.finesse ?? []), [14.3, H + 2.8, 0.8, 2.8, O], [5.8, COU - 0.1, 8.4, 0.4, O], ...(chapeau ?? [])], lui),
    ...porter(habits, ['pieds', 'dos'], 'devant', heure, a),
    ...porter(habits, ['cou'], 'devant', heure, a).map(A_LUI.cou),
    ...f.visage(a, estFerme, estBebe ? 1.12 : 1, estSerieux).map(([x, y, l, h, teinte]): Pixel => [x, y, l, h, teinte === P ? lui.peau : teinte]),
    ...(estBebe ? TETINE.map(A_LUI.bouche) : []),
    ...porter(habits, ['tete'], 'devant', heure, a).map(A_LUI.tete),
    ...porter(habits, ['yeux'], 'devant', heure, a).map(A_LUI.yeux),
    ...(f.devant ?? []),
    ...(libre ? teindre(f.arme?.tenue(gauche, droite) ?? [], lui) : []),
  ]
}

/** La couleur de ses mains, quand elles se servent d'un objet. */
export const mainDe = (cle: AFormer, peau: string) => (FORMES[cle].main === P ? peau : FORMES[cle].main)
