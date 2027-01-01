// Où va chaque petite info, contre le bord droit. Tout se compte en cellules, deux fois plus hautes que larges.
import type { Forme, Tableau } from '../types'
import type { Mesure } from './mesures'

export type Taille = Tableau['taille']
type Cotes = {
  /** La largeur d'une colonne, et la hauteur de tout le tableau. */
  colonne: number
  h: number
  /** Combien de petits chiffres s'empilent dans une colonne. */
  pile: number
  barre: { l: number; h: number }
  /** Un pixel de l'anneau, qui en fait sept de large. */
  pixel: number
  courbe: { l: number; h: number }
  /** Le signe et le chiffre sur la même ligne. */
  estEnLigne: boolean
}

export const COTES: Record<Taille, Cotes> = {
  normale: { colonne: 4.2, h: 4.8, pile: 2, barre: { l: 0.8, h: 3.5 }, pixel: 0.52, courbe: { l: 3.6, h: 1.9 }, estEnLigne: false },
  petite: { colonne: 3.5, h: 3.5, pile: 3, barre: { l: 0.6, h: 2.3 }, pixel: 0.42, courbe: { l: 2.8, h: 1.1 }, estEnLigne: true },
}
/** La place d'une ligne de petit texte. */
export const LIGNE = 1.1

/** Celles qui prennent toute la hauteur ; les autres s'empilent. */
const HAUTES: readonly Forme[] = ['barre', 'anneau', 'courbe']
export const estHaute = (f: Forme) => HAUTES.includes(f)

/** Sous une jauge, chaque lettre compte : « 79% », sans l'espace, qui y prend la place d'un chiffre. */
export const serrer = (valeur: string) => valeur.replace(/\s(?=[%$kM]$)/, '')

/** Les chiffres ont tous la même largeur ; la ponctuation prend moins. Mesuré sur l'app, en taille de texte normale. */
const largeurTexte = (texte: string) => [...texte].reduce((l, c) => l + (/[ .,:'’/]/.test(c) ? 0.5 : /[mMwW%]/.test(c) ? 1.25 : 0.95), 0)
/** Le dessin au-dessus d'un chiffre qui s'empile : son signe, ses points ou ses marches. */
export const LARGEUR_SIGNE: Partial<Record<Forme, (m: Pick<Mesure, 'suite'>) => number>> = { chiffre: () => 2.2, points: m => Math.max(1, m.suite.length) * 0.55, marches: () => 2.6 }

/** La place qu'il faut à une info, avec un peu d'air de chaque côté : coupée, elle ne se lit plus. */
export function largeurDe(m: Pick<Mesure, 'forme' | 'valeur' | 'suite'>, taille: Taille) {
  const c = COTES[taille]
  const texte = largeurTexte(serrer(m.valeur)) + 0.8
  const signe = LARGEUR_SIGNE[m.forme]?.(m) ?? 0

  return Math.max(c.colonne, estHaute(m.forme) ? texte : c.estEnLigne ? texte + signe + 0.2 : Math.max(texte, signe))
}

/** Une place : `rang` dans la liste des mesures, et le rectangle, compté depuis le coin en haut à gauche du tableau. */
export type Case = { rang: number; x: number; y: number; l: number; h: number }
export type Rangement = {
  l: number
  h: number
  cases: Case[]
}

/** L'air laissé contre le bord droit, où passe la barre de défilement de la discussion. */
export const BORD = 0.9
/** Entre deux rangées. */
export const ECART = 0.6

/** La largeur habituelle : un cinquième de la place, pour laisser le texte tranquille. */
export const largeurMax = (colonnes: number) => Math.max(10, Math.min(32, colonnes * 0.2))

type AMontrer = Pick<Mesure, 'forme' | 'valeur' | 'suite'>

/**
 * Range toutes les infos dans cette largeur, les petits chiffres les uns sur les autres, en colonnes bien droites.
 * La première rangée est en bas, contre la barre de texte ; les suivantes montent, et aucune info n'est laissée de côté.
 */
export function ranger(mesures: readonly AMontrer[], taille: Taille, large: number): Rangement {
  const c = COTES[taille]
  const blocs: { l: number; rangs: number[]; estPile: boolean }[] = []

  mesures.forEach((m, rang) => {
    const estPile = !estHaute(m.forme)
    const libre = estPile ? blocs.find(x => x.estPile && x.rangs.length < c.pile) : undefined
    const l = largeurDe(m, taille)

    if (libre === undefined) {
      blocs.push({ l, rangs: [rang], estPile })
    } else {
      libre.rangs.push(rang)
      libre.l = Math.max(libre.l, l)
    }
  })

  if (blocs.length === 0) {
    return { l: 0, h: 0, cases: [] }
  }
  /** La colonne d'un bloc quand il y en a `n` : la rangée du haut, pas toujours pleine, se cale à droite. */
  const colonneDe = (i: number, n: number) => (i % n) + n - Math.min(n, blocs.length - Math.floor(i / n) * n)
  const largeurs = (n: number) => Array.from({ length: n }, (_, k) => Math.max(0, ...blocs.filter((_, i) => colonneDe(i, n) === k).map(b => b.l)))
  const tient = (n: number) => largeurs(n).reduce((a, b) => a + b, BORD) <= large
  let n = blocs.length
  while (n > 1 && !tient(n)) n--
  // Le même nombre de rangées, mais mieux remplies : cinq se rangent en trois et deux, pas en quatre et un.
  const rangees = Math.ceil(blocs.length / n)
  while (n > 1 && Math.ceil(blocs.length / (n - 1)) === rangees && tient(n - 1)) n--

  const ls = largeurs(n)
  const hauteurs = Array.from({ length: rangees }, (_, k) => {
    const ici = blocs.slice(k * n, (k + 1) * n)

    return ici.some(b => !b.estPile) ? c.h : (Math.max(...ici.map(b => b.rangs.length)) * c.h) / c.pile
  })
  const h = hauteurs.reduce((a, b) => a + b, 0) + (rangees - 1) * ECART
  const cases = blocs.flatMap((b, i) => {
    const k = Math.floor(i / n)
    const colonne = colonneDe(i, n)
    const x = ls.slice(0, colonne).reduce((a, v) => a + v, 0)
    const bas = h - hauteurs.slice(0, k).reduce((a, v) => a + v + ECART, 0)
    const haut = b.estPile ? c.h / c.pile : c.h

    // Une pile pas pleine pose son contenu en bas, à la hauteur des autres chiffres.
    return b.rangs.map((rang, j) => ({ rang, x, y: bas - (b.rangs.length - j) * haut, l: ls[colonne] ?? b.l, h: haut }))
  })

  return { l: ls.reduce((a, v) => a + v, BORD), h, cases }
}

/** La place qu'on veut bien donner : la largeur de départ, celle à ne pas dépasser, la hauteur voulue et la hauteur de la fenêtre. */
export type Place = { mini: number; maxi: number; haut: number; plafond: number }
const PAS = 4

/** La taille et la largeur où tout tient : d'abord en montant, puis en s'élargissant, et en petit s'il le faut. */
export function choisir(mesures: readonly AMontrer[], voulue: Taille, { mini, maxi, haut, plafond }: Place): { taille: Taille; large: number } {
  const large = Math.max(mini, maxi)
  const tient = (taille: Taille, l: number, h: number) => ranger(mesures, taille, l).h <= h + 0.01

  for (const taille of voulue === 'petite' ? (['petite'] as const) : ([voulue, 'petite'] as const)) {
    for (let l = mini; l < large + PAS; l += PAS) {
      if (tient(taille, Math.min(l, large), haut)) {
        return { taille, large: Math.min(l, large) }
      }
    }
  }
  // Une fenêtre minuscule et beaucoup d'infos : toute la hauteur, puis ce qu'il faut de largeur.
  let l = large
  while (l < 4 * large && !tient('petite', l, plafond)) l += PAS

  return { taille: 'petite', large: l }
}

export type Rect = { x: number; y: number; l: number; h: number }
export const estDans = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.l && y >= r.y && y <= r.y + r.h

// Le détail, qui s'ouvre au clic.
export const DETAIL = { l: 25, hMax: 11.5 }
/** La hauteur d'un tableau qui n'a qu'une rangée. */
const UNE_RANGEE = COTES.normale.h + 0.01
const MARGE = 0.45
const TITRE = 1.3
const ACTION = 1.4
const HISTO = 2.6
/** Ce qui tient sur une ligne, en lettres. */
const LETTRES = 31

export type PlanDetail = Rect & { titre: Rect; lignes: (Rect & { rangees: number })[]; histo: Rect | null; actions: Rect[] }
export const rangeesDe = (texte: string) => Math.max(1, Math.ceil(texte.length / LETTRES))

type Contenu = Pick<Mesure, 'lignes' | 'histo' | 'actions'>
export const hauteurDetail = (m: Contenu) =>
  2 * MARGE + TITRE + m.lignes.reduce((h, l) => h + (l.valeur === '' ? rangeesDe(l.texte) : 1) * LIGNE, 0) + (m.histo.length > 0 ? HISTO : 0) + m.actions.length * ACTION

/**
 * Au-dessus du tableau ; à sa gauche, en face de l'info touchée, quand il a plusieurs rangées ou que la hauteur manque.
 * Ce qui ne tient pas est laissé de côté, les actions en dernier. `bas` : ce qu'il y a sous l'info touchée.
 */
export function planDetail(m: Contenu, zone: { l: number; h: number }, tableau: { l: number; h: number }, bas = 0): PlanDetail {
  const estAuDessus = tableau.h <= UNE_RANGEE && zone.h - tableau.h >= hauteurDetail(m) - 0.01
  const h = Math.min(hauteurDetail(m), estAuDessus ? zone.h - tableau.h : zone.h)
  const x = Math.max(0, zone.l - DETAIL.l - (estAuDessus ? BORD : tableau.l))
  const y = estAuDessus ? zone.h - h - tableau.h : Math.max(0, zone.h - h - bas)
  const dans = { x: x + 1, l: DETAIL.l - 2 }
  const pied = y + h - MARGE
  const titre = { ...dans, y: y + MARGE, h: TITRE }
  const debutActions = pied - m.actions.length * ACTION
  let ou = titre.y + TITRE
  const lignes: PlanDetail['lignes'] = []

  for (const l of m.lignes) {
    const rangees = l.valeur === '' ? rangeesDe(l.texte) : 1

    if (ou + rangees * LIGNE > debutActions + 0.01) {
      break
    }
    lignes.push({ ...dans, y: ou, h: rangees * LIGNE, rangees })
    ou += rangees * LIGNE
  }
  const histo = m.histo.length > 0 && ou + HISTO <= debutActions + 0.01 ? { ...dans, y: ou + 0.2, h: HISTO - 0.3 } : null

  return { x, y, l: DETAIL.l, h, titre, lignes, histo, actions: m.actions.map((_, i) => ({ ...dans, y: debutActions + i * ACTION, h: ACTION })).filter(a => a.y >= titre.y + TITRE - 0.01) }
}

/** La zone de dessin, détail compris ; ce qui n'y est pas peint laisse passer la souris. */
export function zoneDe(r: Rangement, mesures: readonly Contenu[]) {
  const detail = Math.min(DETAIL.hMax, Math.max(0, ...mesures.map(hauteurDetail)))

  // L'app ne donne que des cellules entières : arrondie vers le bas, il manquerait une ligne.
  return { l: Math.ceil(r.l + DETAIL.l), h: Math.ceil(r.h <= UNE_RANGEE ? r.h + detail : Math.max(r.h + 1.4, detail)) }
}
