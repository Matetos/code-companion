// Ce que voit le téléphone : son widget lit `data.json`, un fichier de l'artefact privé de la personne, sur son compte Claude.
// Rien ne part avant `/telephone <lien du widget>`. Ensuite partent l'état, des heures et des couleurs : jamais un nom, un message ni un fichier.
import type { EngineInterface } from 'claude-code'

import type { Petit } from '../types'
import { lireBilan } from './bilan'
import { cleJour } from './chiffres'
import { famille, trActuel } from './etat'
import { echanger } from './magasin'

const CLE = 'telephone'
const SERVEUR = 'claude-artifacts'
const FICHIER = 'data.json'

/** Le temps entre deux envois, pour toutes les discussions ensemble. */
export const ECART_MS = 4 * 60_000
/** Tant que ça travaille, le widget a une nouvelle au moins à ce rythme : sans elle, il sait que l'ordinateur s'est tu. */
export const BATTEMENT_MS = 25 * 60_000
/** Une réponse plus courte que ça ne vaut pas un envoi. */
export const COURT_MS = 25_000
/** Une discussion au travail qui ne dit plus rien a été fermée. */
const MUETTE_MS = 12 * 60_000
const SIGNE_MS = 5 * 60_000
/** Une question posée depuis plus longtemps laisse passer le travail des autres. */
const QUESTION_MS = 60 * 60_000
const OUBLI_MS = 12 * 3_600_000
const PETITS_MAX = 5

export type Etat = 'travail' | 'attente' | 'repos'
type Enfant = { etat: Petit['etat']; couleur: string }
/** Ce que dit une discussion. */
export type Part = { etat: Etat; depuis: number; fini: number; dureeMs: number; petits: Enfant[]; vu: number }
export type Telephone = {
  /** L'artefact du widget ; vide tant qu'on ne l'a pas donné. */
  slug: string
  estAllume: boolean
  parts: Record<string, Part>
  /** Le dernier envoi : ce qu'il disait, et quand. */
  essentiel: string
  quand: number
  /** Pourquoi le dernier envoi a raté. */
  souci: string
}
type Vue = { etat: Etat; depuis: number; fini: number; dureeMs: number; petits: Enfant[] }
type Statut = 'busy' | 'waiting' | 'idle'

const objet = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const nombre = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const texte = (v: unknown) => (typeof v === 'string' ? v : '')
const ETATS: Record<Statut, Etat> = { busy: 'travail', waiting: 'attente', idle: 'repos' }

export function lireTelephone(v: unknown): Telephone {
  const lu = objet(v)
  const parts = Object.entries(objet(lu.parts)).map(([id, p]): [string, Part] => {
    const { etat, depuis, fini, dureeMs, petits, vu } = objet(p)

    return [id, { etat: etat === 'travail' || etat === 'attente' ? etat : 'repos', depuis: nombre(depuis), fini: nombre(fini), dureeMs: nombre(dureeMs), petits: Array.isArray(petits) ? (petits as Enfant[]) : [], vu: nombre(vu) }]
  })

  return { slug: texte(lu.slug), estAllume: lu.estAllume === true && texte(lu.slug) !== '', parts: Object.fromEntries(parts), essentiel: texte(lu.essentiel), quand: nombre(lu.quand), souci: texte(lu.souci) }
}

const estActive = (p: Vue) => p.etat !== 'repos' || p.petits.length > 0

/** Toutes les discussions en une seule : ce que fait Claude, quelle que soit la fenêtre. */
export function rassembler(parts: readonly Part[], maintenant: number): Vue {
  const vives = parts.filter(p => maintenant - p.vu < MUETTE_MS)
  const travail = vives.filter(p => p.etat === 'travail' && maintenant - p.depuis >= COURT_MS)
  const attente = vives.filter(p => p.etat === 'attente' && (travail.length === 0 || maintenant - p.depuis < QUESTION_MS))
  const petits = vives.flatMap(p => p.petits).slice(0, PETITS_MAX)
  const rien = { fini: 0, dureeMs: 0, petits }

  if (attente.length > 0) {
    return { ...rien, etat: 'attente', depuis: Math.max(...attente.map(p => p.depuis)) }
  }

  if (travail.length > 0) {
    return { ...rien, etat: 'travail', depuis: Math.min(...travail.map(p => p.depuis)) }
  }
  const derniere = parts.reduce<Part | null>((d, p) => (p.fini > (d?.fini ?? 0) ? p : d), null)

  return { etat: 'repos', depuis: 0, fini: derniere?.fini ?? 0, dureeMs: derniere?.dureeMs ?? 0, petits }
}

const iso = (ms: number) => (ms > 0 ? `${new Date(ms).toISOString().slice(0, 19)}Z` : '')

/** Ce que lira le widget. Ses clés sont aussi celles de `telephone/widget.js`. */
export const donneesDe = (v: Vue, couleur: string, jourMs: number, maintenant: number) =>
  JSON.stringify({ at: iso(maintenant), etat: v.etat, depuis: iso(v.depuis), fini: iso(v.fini), dureeMin: Math.round(v.dureeMs / 60_000), jour: cleJour(maintenant), jourMin: Math.round(jourMs / 60_000), couleur, petits: v.petits })

/** Le fichier tel qu'il est en ligne, et la version où il a été lu. */
export function lireDocument(blocs: readonly string[]): { version: string; contenu: string } | null {
  const tout = blocs.join('\n')
  const version = /"version":"([^"]+)"/.exec(tout)?.[1]
  const contenu = /<(untrusted-document-[0-9a-f]+)>\n?([\s\S]*?)\n?<\/\1>/.exec(tout)?.[2]?.trim()

  return version === undefined || contenu === undefined || contenu === '' ? null : { version, contenu }
}

async function appeler($: EngineInterface, outil: string, args: Record<string, unknown>) {
  const { content, isError } = await $.mcp.call(SERVEUR, outil, args)
  const blocs = content.map(b => (b.type === 'text' ? String(b.text) : ''))

  if (isError) {
    throw new Error(blocs.join(' '))
  }

  return blocs
}

/** Remplace le contenu du fichier. L'app refuse d'elle-même si l'artefact est partagé : il ne part que vers un widget privé. */
async function envoyer($: EngineInterface, slug: string, donnees: string) {
  const lu = lireDocument(await appeler($, 'read_file', { slug, path: FICHIER }))

  if (lu === null) {
    throw new Error(`${FICHIER} illisible`)
  }
  await appeler($, 'edit_version', { slug, base_version: lu.version, path: FICHIER, edits: [{ old_text: lu.contenu, new_text: donnees }] })
}

// --- Ce que fait cette discussion.

const ici = { statut: 'idle' as Statut, debut: 0, question: 0, fini: 0, dureeMs: 0 }
/** Après un envoi raté, cette discussion laisse la place aux autres un moment, de plus en plus long. */
let rates = 0
let reprise = 0

export function noterStatut(statut: Statut, maintenant: number) {
  if (statut === ici.statut) {
    return
  }

  if (ici.statut === 'idle') {
    ici.debut = maintenant
  } else if (statut === 'idle') {
    const dureeMs = maintenant - ici.debut
    Object.assign(ici, dureeMs >= COURT_MS && { fini: maintenant, dureeMs })
  }
  ici.question = statut === 'waiting' ? maintenant : 0
  ici.statut = statut
}

/** À chaque changement, puis toutes les 20 s : dit ce qui se passe ici, et prévient le téléphone s'il y a du neuf. */
export async function suivreTelephone($: EngineInterface, statut: Statut) {
  const maintenant = await $.clock.now()
  noterStatut(statut, maintenant)
  const avant = lireTelephone(await $.store.get(CLE))

  if (!avant.estAllume) {
    return
  }
  const { aspect, estMuet, tous } = await famille($)

  // Un petit est déjà compté chez sa mère.
  if (estMuet) {
    return
  }
  const moi = await $.session.id()
  const etat = ETATS[statut]
  const part: Part = { etat, depuis: etat === 'travail' ? ici.debut : ici.question, fini: ici.fini, dureeMs: ici.dureeMs, petits: tous.map(p => ({ etat: p.etat, couleur: p.couleur ?? '' })), vu: maintenant }
  const fait = await echanger($, CLE, lireTelephone, t => {
    const ancienne = t.parts[moi]
    const estPareille = ancienne !== undefined && JSON.stringify({ ...ancienne, vu: 0 }) === JSON.stringify({ ...part, vu: 0 }) && (!estActive(part) || maintenant - ancienne.vu < SIGNE_MS)
    const parts = estPareille ? t.parts : Object.fromEntries(Object.entries({ ...t.parts, [moi]: part }).filter(([, p]) => maintenant - p.vu < OUBLI_MS))
    const vue = rassembler(Object.values(parts), maintenant)
    const essentiel = JSON.stringify([vue, aspect.couleur])
    const estDu = t.estAllume && maintenant >= reprise && maintenant - t.quand >= ECART_MS && (essentiel !== t.essentiel || (estActive(vue) && maintenant - t.quand >= BATTEMENT_MS))

    return estDu ? { ...t, parts, essentiel, quand: maintenant, souci: '' } : estPareille ? t : { ...t, parts }
  })

  // `quand` n'a changé que pour la discussion qui a pris le tour : elle seule envoie.
  if (fait === null || fait.apres.quand === fait.avant.quand) {
    return
  }
  const jour = lireBilan(await $.store.get('bilan')).jours[cleJour(maintenant)]
  try {
    await envoyer($, fait.apres.slug, donneesDe(rassembler(Object.values(fait.apres.parts), maintenant), aspect.couleur ?? '', jour?.travailMs ?? 0, maintenant))
    rates = 0
  } catch (e) {
    rates += 1
    reprise = maintenant + Math.min(60, 2 ** rates) * 60_000
    const souci = (e instanceof Error ? e.message : String(e)).replace(/\s+/g, ' ').slice(0, 160)
    await echanger($, CLE, lireTelephone, t => (t.quand === maintenant ? { ...t, essentiel: '', quand: fait.avant.quand, souci } : t))
  }
}

// --- La commande.

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i

/** Le numéro de l'artefact : tel quel, ou demandé à l'app quand on donne un lien. */
async function slugDe($: EngineInterface, voulu: string) {
  const direct = UUID.exec(voulu)?.[0]

  return direct ?? /"slug":\s*"([^"]+)"/.exec((await appeler($, 'get_artifact', { slug: voulu })).join('\n'))?.[1] ?? ''
}

export async function reglerTelephone($: EngineInterface, args: string): Promise<string> {
  const tr = await trActuel($)
  const voulu = args.trim()
  const t = lireTelephone(await $.store.get(CLE))

  if (/^(non|off|stop|arr[êe]te?r?)$/i.test(voulu)) {
    await echanger($, CLE, lireTelephone, x => ({ ...x, estAllume: false, parts: {}, essentiel: '', souci: '' }))

    return tr('Le téléphone ne reçoit plus rien.')
  }

  if (voulu === '') {
    const heure = new Date(t.quand).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    return !t.estAllume
      ? tr('Le téléphone n’est pas branché. Tape /telephone suivi du lien de ton widget Claude pour qu’il montre si Claude travaille.')
      : t.souci !== ''
        ? tr('Le dernier envoi au téléphone a raté : {souci}', { souci: t.souci })
        : t.quand === 0
          ? tr('Le téléphone est branché. Rien n’est encore parti.')
          : tr('Le téléphone est branché. Dernier envoi à {heure}.', { heure })
  }
  let slug = ''
  try {
    slug = /^(oui|on)$/i.test(voulu) ? t.slug : await slugDe($, voulu)
  } catch {
    // Un lien faux, ou une app qui n'a pas les artefacts : dit juste en dessous.
  }

  if (slug === '') {
    return tr('Je ne trouve pas ce widget. Donne le lien de son artefact, celui qui commence par claude.ai/artifact.')
  }
  rates = 0
  reprise = 0
  await echanger($, CLE, lireTelephone, x => ({ ...x, slug, estAllume: true, essentiel: '', quand: 0, souci: '' }))

  return tr('Branché. Ton widget saura si Claude travaille, depuis quand, et combien de bébés l’aident. Partent seulement l’état, les heures et les couleurs, vers ton artefact privé. Pour arrêter : /telephone non.')
}
