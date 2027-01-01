import type { Effort, Geste, Humeur, Temperament } from '../types'
import { type Gadget, GADGETS } from './gadgets'

export type Moment = {
  humeur: Humeur
  geste: Geste
  effort: Effort
  temperament: Temperament
  /** Depuis combien de temps il est dans cette humeur, et depuis son dernier objet. */
  depuisMs: number
  dernierMs: number
  /** Le temps passé à travailler depuis ton dernier message. */
  labeurMs: number
  /** L'heure qu'il est, de 0 à 23. */
  heure: number
  /** Les derniers objets qu'il a eus en main : il en prend un autre. */
  recents: readonly Gadget[]
  /** Ceux qu'il a déjà gagnés. */
  objets: readonly Gadget[]
}

/** Le temps qu'il laisse entre deux objets sortis tout seul. À fond, il a autre chose à faire. */
const PAUSE_MS = 75_000
const PAUSE_A_FOND_MS = 180_000

/** Combien il a envie de celui-là maintenant ; 0, pas du tout. */
export function gout(g: Gadget, m: Moment): number {
  const o = GADGETS[g]

  // Au travail, un objet qui a ses gestes ne sort que pendant ceux-là : une loupe quand il cherche.
  if (!o.quand.includes(m.humeur) || m.recents.includes(g) || (m.humeur === 'travail' && o.gestes !== undefined && !o.gestes.includes(m.geste))) {
    return 0
  }
  const [de, a] = o.heures ?? [0, 24]

  return (
    (o.heures === undefined ? 1 : m.heure >= de && m.heure < a ? 3 : 0.3) *
    (o.efforts === undefined || m.humeur !== 'travail' ? 1 : o.efforts.includes(m.effort) ? 2.5 : 0.3) *
    (o.temperaments?.includes(m.temperament) === true ? 3 : 1) *
    // Un café, une douche, un spa : après l'effort.
    (o.apresMs === undefined ? 1 : m.labeurMs >= o.apresMs ? 5 : 0.5)
  )
}

const quiPlaisent = (m: Moment) => m.objets.map(g => ({ g, poids: gout(g, m) })).filter(c => c.poids > 0)

/** Au hasard, mais plus souvent ce dont il a le plus envie. */
export function selonGout(m: Moment, hasard: () => number): Gadget | null {
  const neufs = quiPlaisent(m)
  // Peu d'objets vont avec ce moment-là et il les a tous eus : il reprend le plus ancien plutôt que rien.
  const choix = neufs.length > 0 ? neufs : quiPlaisent({ ...m, recents: m.recents.slice(-2) })
  let de = hasard() * choix.reduce((n, c) => n + c.poids, 0)

  for (const c of choix) {
    de -= c.poids

    if (de < 0) {
      return c.g
    }
  }

  return choix.at(-1)?.g ?? null
}

/** L'objet qu'il sort de lui-même, s'il en a envie maintenant. Posé à peu près toutes les cinq secondes. */
export function envie(m: Moment, hasard: () => number): Gadget | null {
  const pause = m.humeur === 'travail' && m.effort === 'max' ? PAUSE_A_FOND_MS : PAUSE_MS

  return m.dernierMs < pause || m.depuisMs < 8000 || hasard() > 0.15 ? null : selonGout(m, hasard)
}

/** Combien d'objets passent avant qu'un même revienne tout seul. */
const MEMOIRE = 8
export const retenir = (recents: readonly Gadget[], g: Gadget): Gadget[] => [...recents.filter(r => r !== g), g].slice(-MEMOIRE)
