import type { Temperament } from '../types'
import type { Scene } from './caracteres/scene'
import { SCENES_CALME } from './caracteres/scenes-calme'
import { SCENES_COMMUNES } from './caracteres/scenes-communes'
import { SCENES_GENTIL } from './caracteres/scenes-gentil'
import { SCENES_RIEUR } from './caracteres/scenes-rieur'
import { SCENES_VIOLENT } from './caracteres/scenes-violent'

export { entreEux, roleDuPetit, type Scene } from './caracteres/scene'

/** Toutes les scènes ; celles d'un caractère sont dans `caracteres/`. */
export const SCENES: readonly Scene[] = [...SCENES_COMMUNES, ...SCENES_CALME, ...SCENES_RIEUR, ...SCENES_GENTIL, ...SCENES_VIOLENT]

export const sceneDe = (cle: string | undefined): Scene | undefined => SCENES.find(s => s.cle === cle)

export function choisirScene(temperament: Temperament, derniere: string, hasard: () => number): Scene | undefined {
  const possibles = SCENES.filter(s => s.temperaments?.includes(temperament) ?? true)
  // Celles de son caractère passent devant les scènes communes.
  const choix = possibles.map(s => ({ s, poids: (s.poids ?? 1) * (s.temperaments === undefined ? 1 : 3) })).filter((c, _, tous) => tous.length === 1 || c.s.cle !== derniere)
  let de = hasard() * choix.reduce((n, c) => n + c.poids, 0)

  for (const c of choix) {
    de -= c.poids

    if (de < 0) {
      return c.s
    }
  }

  return choix.at(-1)?.s
}
