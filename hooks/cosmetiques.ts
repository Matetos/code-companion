import type { Emplacement, Tenue } from '../types'
import type { Allure, Pixel } from './bot'
import { COU } from './garde-robe/cou'
import type { Cosmetique } from './garde-robe/dessin'
import { DOS } from './garde-robe/dos'
import { MAIN } from './garde-robe/main'
import { MOTIF } from './garde-robe/motif'
import { PIEDS } from './garde-robe/pieds'
import { TETE } from './garde-robe/tete'
import { YEUX } from './garde-robe/yeux'

/**
 * La garde-robe, un fichier par emplacement dans `garde-robe/`. Un cosmétique dessine dans la grille du bot (20 × 16) :
 * le corps va de x 4 à 16 et de y 5 à 13, les yeux sont vers y 8, l'antenne en x 9 à 11 et son voyant en y 1,3 à 3,1.
 * Le voyant doit rester visible : rien entre x 8 et 12 et entre y 1 et 3,1.
 * Un cosmétique compte moins de 15 rectangles, et rien n'y bat plus d'une fois par seconde : il est redessiné huit à
 * douze fois par seconde, pas plus.
 * Tout suit le corps quand il saute ou s'écrase : ne pas ajouter `a.dx` ni `a.dy`. Ce qui se porte aux yeux suit le
 * regard, ce qu'il tient suit sa main gauche, et ses chaussures suivent ses pattes.
 */
export type { Cosmetique } from './garde-robe/dessin'
export { TENUES } from './garde-robe/tenues'

export const EMPLACEMENTS: Record<Emplacement, string> = { tete: 'Tête', yeux: 'Yeux', cou: 'Cou', dos: 'Dos', main: 'Main', pieds: 'Pieds', motif: 'Motif' }
const TOUS = Object.keys(EMPLACEMENTS) as Emplacement[]

export const COSMETIQUES: Record<Emplacement, Record<string, Cosmetique>> = { tete: TETE, yeux: YEUX, cou: COU, dos: DOS, main: MAIN, pieds: PIEDS, motif: MOTIF }

export const estPorte = (e: Emplacement, v: unknown): v is string => typeof v === 'string' && Object.hasOwn(COSMETIQUES[e], v)

/** Ce qu'il porte, nettoyé de ce qui n'existe pas ou plus. */
export function lireTenue(v: unknown): Tenue {
  const lu = typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}

  return Object.fromEntries(TOUS.filter(e => estPorte(e, lu[e])).map(e => [e, lu[e]]))
}

/** Les chances qu'il porte quelque chose à cet endroit, quand il s'habille au hasard : rarement tout à la fois. */
const CHANCES: Record<Emplacement, number> = { tete: 0.9, yeux: 0.5, cou: 0.5, dos: 0.5, main: 0.45, pieds: 0.5, motif: 0.4 }

/** Une tenue tirée au sort, jamais vide. `permis` dit ce qu'il a déjà, par la clé de sa serrure : « tete:casquette ». */
export function auHasard(hasard: () => number, permis: (cle: string) => boolean = () => true): Tenue {
  const aLui = (e: Emplacement) => Object.keys(COSMETIQUES[e]).filter(cle => permis(`${e}:${cle}`))
  const tirer = (e: Emplacement) => {
    const tous = aLui(e)

    return tous[Math.min(tous.length - 1, Math.floor(hasard() * tous.length))] ?? ''
  }
  const tiree: Tenue = Object.fromEntries(TOUS.filter(e => hasard() < CHANCES[e] && aLui(e).length > 0).map(e => [e, tirer(e)]))

  return Object.keys(tiree).length > 0 ? tiree : { tete: tirer('tete') }
}

export const estMemeTenue = (a: Tenue, b: Tenue) => TOUS.every(e => a[e] === b[e])

/** Les pixels de la tenue à ces endroits, d'un côté ou de l'autre du corps. */
export const porter = (tenue: Tenue, ou: readonly Emplacement[], cote: 'devant' | 'derriere', t: number, a: Allure): readonly Pixel[] =>
  ou.flatMap(e => COSMETIQUES[e][tenue[e] ?? '']?.[cote]?.(t, a) ?? [])
