import type { Etat, Lampes } from '../types'
import type { Pixel } from './bot'
import { bond, onde, voile } from './garde-robe/dessin'

/** Chaque forme tient dans un carré de 2 sur 2 autour de zéro. */
const CARREE = [[-1, -0.9, 2, 1.8]] as const
const RONDE = [[-0.55, -1, 1.1, 2], [-1, -0.55, 2, 1.1], [-0.83, -0.83, 1.66, 1.66]] as const
const ETOILE = [[-0.32, -1.25, 0.64, 2.5], [-1.25, -0.32, 2.5, 0.64], [-0.7, -0.7, 1.4, 1.4]] as const
const COEUR = [[-1.1, -0.95, 0.95, 0.9], [0.15, -0.95, 0.95, 0.9], [-1.1, -0.55, 2.2, 0.75], [-0.75, 0.2, 1.5, 0.45], [-0.35, 0.6, 0.7, 0.45]] as const
const TRIANGLE = [[-0.3, -1.05, 0.6, 0.6], [-0.7, -0.5, 1.4, 0.65], [-1.15, 0.1, 2.3, 0.8]] as const
const CROIX = [[-1.05, -1, 0.75, 0.7], [0.3, -1, 0.75, 0.7], [-0.6, -0.45, 1.2, 0.9], [-1.05, 0.3, 0.75, 0.7], [0.3, 0.3, 0.75, 0.7]] as const
type Traits = readonly (readonly [number, number, number, number])[]

/** La forme de la petite lumière ; « parlante » en a une par état, pour qui distingue mal les couleurs. */
export const FORMES: Record<string, { nom: string; traits: (e: Etat) => Traits }> = {
  carree: { nom: 'Carrée', traits: () => CARREE },
  ronde: { nom: 'Ronde', traits: () => RONDE },
  etoile: { nom: 'Étoile', traits: () => ETOILE },
  coeur: { nom: 'Cœur', traits: () => COEUR },
  parlante: { nom: 'Une par état', traits: e => ({ travail: CARREE, attente: TRIANGLE, calme: COEUR, souci: CROIX })[e] },
}
export const EFFETS: Record<string, { nom: string }> = {
  travail: { nom: 'Clignote au travail' },
  fixe: { nom: 'Fixe' },
  pulsee: { nom: 'Pulsée' },
  clignotante: { nom: 'Clignotante' },
  halo: { nom: 'Halo' },
  gyrophare: { nom: 'Gyrophare' },
}
export const FORME = 'carree'
export const EFFET = 'travail'
export const estForme = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(FORMES, v)
export const estEffet = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(EFFETS, v)

const ETEINTE = '#85797a'

/** Le voyant au bout de l'antenne, son centre en `x`, `y`. `lampes` donne de vraies couleurs ; `taille` grossit celui d'un petit. */
export function voyant(lampes: Lampes, etat: Etat, t: number, x: number, y: number, taille: readonly [number, number] = [1, 1]): Pixel[] {
  const { forme = FORME, effet = EFFET } = lampes
  const estEteinte = (effet === 'travail' && etat === 'travail' && t % 1400 >= 800) || (effet === 'clignotante' && t % 1200 >= 820)
  const teinte = estEteinte ? ETEINTE : lampes[etat]
  const pouls = effet === 'pulsee' ? onde(t, 1700) : 0
  const [l, h] = [taille[0] * (1 + 0.14 * pouls), taille[1] * (1 + 0.14 * pouls)]
  const rond = (r: number, alpha: number): Pixel[] => [[x - r * l, y - r * 0.6 * h, 2 * r * l, 1.2 * r * h, voile(teinte, alpha)], [x - r * 0.6 * l, y - r * h, 1.2 * r * l, 2 * r * h, voile(teinte, alpha)]]
  const tour = Math.cos((t / 2400) * 2 * Math.PI)
  const faisceau = 3.4 * bond(t + 600, 1200)
  const lueur: Pixel[] =
    !teinte.startsWith('#') || teinte.length !== 7
      ? []
      : effet === 'halo'
        ? [...rond(2.2, 0.13), ...rond(1.6, 0.2)]
        : effet === 'pulsee'
          ? rond(1.7, 0.16 + 0.12 * pouls)
          : effet === 'gyrophare'
            ? [[tour > 0 ? x : x - faisceau * l, y - 0.45 * h, faisceau * l, 0.9 * h, voile(teinte, 0.4)], [tour > 0 ? x + faisceau * 0.5 * l : x - faisceau * l, y - 0.8 * h, faisceau * 0.5 * l, 1.6 * h, voile(teinte, 0.25)]]
            : []
  const traits = (FORMES[forme] ?? FORMES[FORME])?.traits(etat) ?? CARREE

  return [...lueur, ...traits.map(([a, b, c, d]): Pixel => [x + a * l, y + b * h, c * l, d * h, teinte])]
}
