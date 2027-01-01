import type { Geste, Temperament } from '../types'
import { PAROLES_CALME } from './caracteres/paroles-calme'
import { PAROLES_GENTIL } from './caracteres/paroles-gentil'
import { PAROLES_RIEUR } from './caracteres/paroles-rieur'
import { PAROLES_VIOLENT } from './caracteres/paroles-violent'
import type { AVIS, PHRASES } from './paroles'
import type { Genre } from './reactions'

/** Ce que dit un caractère. À part de son dessin : un dessin muet n'a pas à charger cent kilos de phrases. */
export type Dires = {
  /** Ses phrases, par humeur, par geste au travail, ou par ce qu'on lui fait. Trous possibles : {projet}, et {n} pour ses vols. */
  phrases: Partial<Record<keyof typeof PHRASES | Geste, readonly string[]>>
  /** Ses réactions. Mêmes trous que dans `REACTIONS`. */
  reactions: Partial<Record<Genre, readonly string[]>>
  /** Ses remarques sur un message qu'il vient de lire. */
  avis: Partial<Record<keyof typeof AVIS, readonly string[]>>
}

export const DIRES: Record<Temperament, Dires> = {
  normal: { phrases: {}, reactions: {}, avis: {} },
  calme: PAROLES_CALME,
  rieur: PAROLES_RIEUR,
  gentil: PAROLES_GENTIL,
  violent: PAROLES_VIOLENT,
}

/** Les phrases à tirer : les siennes la plupart du temps, sinon les communes. Quand il n'en a que deux, une fois sur deux, pour ne pas radoter. */
export const auCaractere = (siennes: readonly string[] | undefined, communes: readonly string[], part: number, hasard: () => number): readonly string[] =>
  siennes !== undefined && siennes.length > 0 && (communes.length === 0 || hasard() < (siennes.length > 2 ? part : Math.min(part, 0.5))) ? siennes : communes
