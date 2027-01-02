import type { Temperament } from '../types'
import type { Allure, Pixel, Pose } from './bot'
import { CALME } from './caracteres/calme'
import { GENTIL } from './caracteres/gentil'
import { RIEUR } from './caracteres/rieur'
import { VIOLENT } from './caracteres/violent'

/** Un caractère : ce qu'il change à sa façon de bouger et de parler. Tout est facultatif, sauf son nom. Un fichier par caractère dans `caracteres/` ; ses phrases, lourdes, sont dans `dires.ts`. */
export type Caractere = {
  nom: string
  signe: string
  aide: string
  /** La vitesse de ses gestes : 1 d'habitude. */
  tempo: number
  /** Combien il parle, par rapport au réglage : 2 fait des silences deux fois plus courts. */
  bagou: number
  /** La part de ses phrases à lui, le reste venant des phrases communes : 0 à 1. */
  part: number
  /** Retouche une allure. */
  allure?: (pose: Pose, a: Allure, t: number) => Partial<Allure>
  /** Ce qu'il a toujours sur lui : des sourcils, une aura… `estPetit` : pas de bouche à dessiner, il a une tétine ou n'en a pas. */
  devant?: (pose: Pose, t: number, a: Allure, estPetit?: boolean) => Pixel[]
  derriere?: (pose: Pose, t: number, a: Allure) => Pixel[]
}

const base = { tempo: 1, bagou: 1, part: 0.7 }

export const TEMPERAMENTS: Record<Temperament, Caractere> = {
  normal: { ...base, nom: 'Normal', signe: '🙂', aide: 'Un peu de tout.' },
  calme: CALME,
  rieur: RIEUR,
  gentil: GENTIL,
  violent: VIOLENT,
}
export const estTemperament = (v: unknown): v is Temperament => typeof v === 'string' && Object.hasOwn(TEMPERAMENTS, v)
