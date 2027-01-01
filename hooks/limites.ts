import type { Limite } from '../types'
import { duree, moment, pourcent as ecrire } from './chiffres'
import { ORANGE, ROUGE, VERT } from './couleurs'
import { type Parlee, remplir, traduire } from './langues'

export { duree } from './chiffres'

const HEURE_MS = 3_600_000
const FENETRES = [
  { cle: 'session', sorte: 'five_hour', nom: 'Session', dureeMs: 5 * HEURE_MS },
  { cle: 'semaine', sorte: 'seven_day', nom: 'Semaine', dureeMs: 7 * 24 * HEURE_MS },
] as const

export type Jauge = {
  /** Une clé de `INFOS`. */
  cle: string
  nom: string
  pourcent: number
  couleur: string
  valeur: string
  reste: string
  /** Le jour et l'heure de la remise à zéro. */
  quand: string
  /** Où ça mène si la suite ressemble au début ; vide quand c'est trop tôt pour le dire. */
  rythme: string
}

export const couleurDe = (pourcent: number) => (pourcent >= 85 ? ROUGE : pourcent >= 60 ? ORANGE : VERT)

/** Trop tôt dans la fenêtre, une règle de trois dit n'importe quoi. */
const ASSEZ = 0.08

/** Une règle de trois : à ce rythme, plein avant la remise à zéro, ou à combien on y arrive. */
function rythmeDe(pourcent: number, fin: number, dureeMs: number, maintenant: number, langue: Parlee) {
  const ecoule = dureeMs - (fin - maintenant)

  if (pourcent < 3 || pourcent >= 100 || ecoule < dureeMs * ASSEZ) {
    return ''
  }
  const auReset = (pourcent * dureeMs) / ecoule

  return auReset >= 100
    ? remplir(traduire(langue, 'À ce rythme, plein {quand}'), { quand: moment(fin - dureeMs + (100 * ecoule) / pourcent, maintenant, langue) })
    : remplir(traduire(langue, 'À ce rythme, {n} au reset'), { n: ecrire(Math.round(auReset), langue) })
}

/** Les deux jauges, toujours, la semaine en dernier ; une fenêtre dont l'heure de remise à zéro est passée repart de 0. */
export const jauges = (limites: readonly Limite[], maintenant: number, langue: Parlee = 'fr'): Jauge[] =>
  FENETRES.map(({ cle, sorte, nom, dureeMs }) => {
    const l = limites.find(x => x.kind === sorte)

    if (l === undefined) {
      return { cle, nom, pourcent: 0, couleur: VERT, valeur: '–', reste: '', quand: '', rythme: '' }
    }
    const fin = l.resetsAt === undefined ? Number.NaN : Date.parse(l.resetsAt)
    const estPassee = fin <= maintenant
    const pourcent = estPassee ? 0 : Math.max(0, Math.min(100, Math.round(l.percentUsed)))
    const estConnue = !Number.isNaN(fin) && !estPassee

    return {
      cle,
      nom,
      pourcent,
      couleur: couleurDe(pourcent),
      valeur: ecrire(pourcent, langue),
      reste: estConnue ? duree(fin - maintenant, langue) : '',
      quand: estConnue ? moment(fin, maintenant, langue) : '',
      rythme: estConnue ? rythmeDe(pourcent, fin, dureeMs, maintenant, langue) : '',
    }
  })
