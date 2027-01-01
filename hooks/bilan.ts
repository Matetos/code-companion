// Les comptes de la journée et de la semaine. Rien que des calculs : `suivi.ts` les garde, `panneau-bilan.tsx` les montre.
import type { Bilan, Jour } from '../types'
import { cleJour, deCleJour, midi } from './chiffres'

export const JOUR_VIDE: Jour = {
  messages: 0,
  reponses: 0,
  travailMs: 0,
  outils: 0,
  fichiers: 0,
  ecrits: 0,
  lus: 0,
  cout: 0,
  longueMs: 0,
  assistants: 0,
  tours: 0,
  discussions: 0,
  debut: 0,
  fin: 0,
  heures: [],
  projets: {},
}
export const BILAN_VIDE: Bilan = { jours: {}, vus: { jour: '', fichiers: [], discussions: [] }, serie: { jours: 0, dernier: '', record: 0 } }

/** Au-delà, les vieux jours s'en vont. */
const GARDES = 60

const NOMBRES = ['messages', 'reponses', 'travailMs', 'outils', 'fichiers', 'ecrits', 'lus', 'cout', 'longueMs', 'assistants', 'tours', 'discussions', 'debut', 'fin'] as const satisfies readonly (keyof Jour)[]
const nombre = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)
const objet = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const textes = (v: unknown) => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : [])

function lireJour(v: unknown): Jour {
  const lu = objet(v)
  const jour: Jour = { ...JOUR_VIDE }
  for (const n of NOMBRES) jour[n] = nombre(lu[n])

  return {
    ...jour,
    heures: Array.isArray(lu.heures) ? lu.heures.slice(0, 24).map(nombre) : [],
    projets: Object.fromEntries(Object.entries(objet(lu.projets)).map(([nom, ms]) => [nom, nombre(ms)])),
  }
}

/** Ce qui est gardé, complété et débarrassé de ce qu'on ne connaît pas. */
export function lireBilan(v: unknown): Bilan {
  const lu = objet(v)
  const vus = objet(lu.vus)
  const serie = objet(lu.serie)
  const jours = Object.entries(objet(lu.jours)).filter(([cle]) => !Number.isNaN(deCleJour(cle)))

  return {
    jours: Object.fromEntries(jours.map(([cle, j]) => [cle, lireJour(j)])),
    vus: { jour: typeof vus.jour === 'string' ? vus.jour : '', fichiers: textes(vus.fichiers), discussions: textes(vus.discussions) },
    serie: { jours: nombre(serie.jours), dernier: typeof serie.dernier === 'string' ? serie.dernier : '', record: nombre(serie.record) },
  }
}

/** Un petit nom pour un long chemin : de quoi le reconnaître, sans garder le chemin. */
export function empreinte(texte: string): string {
  let n = 2166136261
  for (const c of texte.replace(/\\/g, '/').toLowerCase()) n = Math.imul(n ^ (c.codePointAt(0) ?? 0), 16777619) >>> 0

  return n.toString(36)
}

/** Ce qui vient d'arriver, à ajouter à la journée. */
export type Ajout = Partial<Pick<Jour, 'messages' | 'reponses' | 'travailMs' | 'outils' | 'ecrits' | 'lus' | 'cout' | 'longueMs' | 'assistants' | 'tours'>> & {
  /** Le projet où ce temps a été passé. */
  projet?: string
  /** Les empreintes des fichiers modifiés, et de la discussion. */
  fichiers?: readonly string[]
  discussion?: string
}

const estOuvre = (t: number) => ![0, 6].includes(new Date(t).getDay())

/** La série tient-elle encore ce jour-là ? Un samedi ou un dimanche sans lui ne la casse pas. */
function tient(dernier: string, aujourdhui: number) {
  const depuis = deCleJour(dernier)

  if (Number.isNaN(depuis) || aujourdhui < depuis) {
    return false
  }

  // Trois jours d'affilée ont toujours un jour de semaine : ça s'arrête vite.
  for (let t = midi(depuis, 1); cleJour(t) !== cleJour(aujourdhui); t = midi(t, 1)) {
    if (estOuvre(t)) {
      return false
    }
  }

  return true
}

/** La série d'aujourd'hui, même si la journée n'a pas encore commencé. */
export const serieDe = (b: Bilan, maintenant: number) => (b.serie.dernier === cleJour(maintenant) || tient(b.serie.dernier, maintenant) ? b.serie.jours : 0)

/** Deux bilans en un, après un changement d'ordinateur. Un même jour ne s'additionne pas : on garde le plus rempli. */
export function reunirBilans(ici: Bilan, la: Bilan): Bilan {
  const jours = { ...ici.jours }
  for (const [cle, j] of Object.entries(la.jours)) {
    if ((jours[cle]?.messages ?? -1) < j.messages) jours[cle] = j
  }
  const recente = la.serie.dernier > ici.serie.dernier || (la.serie.dernier === ici.serie.dernier && la.serie.jours > ici.serie.jours) ? la.serie : ici.serie

  return { jours, vus: ici.vus, serie: { ...recente, record: Math.max(ici.serie.record, la.serie.record) } }
}

/** Ajoute ce qui vient d'arriver à la journée en cours. */
export function ajouter(b: Bilan, a: Ajout, maintenant: number): Bilan {
  const jour = cleJour(maintenant)
  const avant = b.jours[jour] ?? JOUR_VIDE
  const vus = b.vus.jour === jour ? b.vus : { jour, fichiers: [], discussions: [] }
  const fichiers = [...new Set([...vus.fichiers, ...(a.fichiers ?? [])])]
  const discussions = [...new Set([...vus.discussions, ...(a.discussion === undefined ? [] : [a.discussion])])]
  const messages = a.messages ?? 0
  const heure = new Date(maintenant).getHours()
  const neuf: Jour = {
    messages: avant.messages + messages,
    reponses: avant.reponses + (a.reponses ?? 0),
    travailMs: avant.travailMs + (a.travailMs ?? 0),
    outils: avant.outils + (a.outils ?? 0),
    fichiers: fichiers.length,
    ecrits: avant.ecrits + (a.ecrits ?? 0),
    lus: avant.lus + (a.lus ?? 0),
    cout: avant.cout + (a.cout ?? 0),
    longueMs: Math.max(avant.longueMs, a.longueMs ?? 0),
    assistants: avant.assistants + (a.assistants ?? 0),
    tours: avant.tours + (a.tours ?? 0),
    discussions: discussions.length,
    debut: messages > 0 && avant.debut === 0 ? maintenant : avant.debut,
    fin: messages > 0 ? maintenant : avant.fin,
    heures: messages > 0 ? Array.from({ length: 24 }, (_, h) => (avant.heures[h] ?? 0) + (h === heure ? messages : 0)) : avant.heures,
    projets: a.travailMs === undefined || a.projet === undefined ? avant.projets : { ...avant.projets, [a.projet]: (avant.projets[a.projet] ?? 0) + a.travailMs },
  }
  const limite = cleJour(midi(maintenant, -GARDES))
  const jours = messages > 0 && b.serie.dernier !== jour ? serieDe(b, maintenant) + 1 : b.serie.jours

  return {
    jours: { ...Object.fromEntries(Object.entries(b.jours).filter(([cle]) => cle > limite)), [jour]: neuf },
    vus: { jour, fichiers, discussions },
    serie: messages > 0 ? { jours, dernier: jour, record: Math.max(b.serie.record, jours) } : b.serie,
  }
}

export const jourDe = (b: Bilan, t: number): Jour => b.jours[cleJour(t)] ?? JOUR_VIDE

/** Les sept jours qui finissent `decalage` jours avant aujourd'hui, du plus ancien au plus récent. */
export const septJours = (b: Bilan, maintenant: number, decalage = 0) =>
  Array.from({ length: 7 }, (_, i) => {
    const t = midi(maintenant, i - 6 - decalage)

    return { t, jour: jourDe(b, t) }
  })

/** Plusieurs journées en une. */
export function somme(jours: readonly Jour[]): Jour {
  const total: Jour = { ...JOUR_VIDE, heures: Array.from({ length: 24 }, () => 0), projets: {} }

  for (const j of jours) {
    for (const n of ['messages', 'reponses', 'travailMs', 'outils', 'fichiers', 'ecrits', 'lus', 'cout', 'assistants', 'tours', 'discussions'] as const) total[n] += j[n]
    total.longueMs = Math.max(total.longueMs, j.longueMs)
    j.heures.forEach((n, h) => (total.heures[h] = (total.heures[h] ?? 0) + n))
    for (const [nom, ms] of Object.entries(j.projets)) total.projets[nom] = (total.projets[nom] ?? 0) + ms
  }

  return total
}

/** L'heure où il y a eu le plus de messages ; `null` quand il y en a trop peu pour le dire. */
export function heurePleine(j: Jour): number | null {
  const plus = Math.max(0, ...j.heures)

  return j.messages < 10 || plus === 0 ? null : j.heures.indexOf(plus)
}

// Des ordres de grandeur, pour rire : un mot français fait à peu près un jeton et demi, une page 300 mots.
const PAGE = 450
const MISERABLES = 1_000_000
const PIZZA_MS = 12 * 60_000
const FILM_MS = 2 * 3_600_000

/** Ce que ces chiffres veulent dire dans la vraie vie : un modèle de phrase, et le nombre qui va dedans. */
export function anecdotes(j: Jour): { modele: string; n: number }[] {
  const pages = Math.round(j.ecrits / PAGE)
  const livres = Math.round(j.lus / MISERABLES)
  const pizzas = Math.round(j.travailMs / PIZZA_MS)
  const films = Math.round(j.travailMs / FILM_MS)

  return [
    ...(pages >= 2 ? [{ modele: 'Il a écrit et réfléchi l’équivalent d’environ {n} pages.', n: pages }] : []),
    ...(livres >= 2 ? [{ modele: 'Il a relu l’équivalent d’environ {n} fois « Les Misérables ». Il dit que la fin est triste à chaque fois.', n: livres }] : []),
    ...(films >= 2 ? [{ modele: 'Pendant qu’il travaillait, tu aurais pu voir {n} films.', n: films }] : pizzas >= 2 ? [{ modele: 'Pendant qu’il travaillait, tu aurais pu cuire {n} pizzas, l’une après l’autre.', n: pizzas }] : []),
    ...(j.outils >= 200 ? [{ modele: 'Il a pris un outil {n} fois. Sa caisse à outils demande une pause.', n: j.outils }] : []),
  ]
}
