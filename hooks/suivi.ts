// Les chiffres du tableau de bord : ce que le moteur dit au passage, gardé pour cette discussion et versé au bilan du jour.
// Rien n'est demandé au modèle ni à un site. `register.tsx` appelle les fonctions `noter…` quand il se passe quelque chose.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import type { Suivi, Tableau } from '../types'
import { pasDuBilan } from './aventure'
import { type Ajout, ajouter, BILAN_VIDE, empreinte, lireBilan } from './bilan'
import { cleJour } from './chiffres'
import { bruiter, famille, projetActuel, trActuel } from './etat'
import { estJeu } from './jeux'
import { echanger } from './magasin'
import { ANNONCES, estGesteMinuteur, lireTableau, OBJECTIFS_MAX, objectifsDu, sonner, TABLEAU_DE_BASE, toucher, tourne } from './minuteur'
import { progresser } from './progres'
import { DE_BASE, FORME_REGLAGES } from './reglages'

export const SUIVI_VIDE: Suivi = {
  contexte: null,
  contenu: [],
  cout: null,
  cache: null,
  modele: '',
  travail: { depuis: 0, ms: 0 },
  debut: 0,
  reponses: [],
  totaux: { nombre: 0, ms: 0, longueMs: 0, ecrits: 0, lus: 0 },
  messages: 0,
  outils: {},
  fichiers: [],
  estPartiel: false,
  taches: [],
  assistants: [],
  git: null,
}

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const suivi = atom({ plugin: 'code-companion', key: 'suivi' } as const, SUIVI_VIDE, { shape: 'suivi-1' })
const bilan = atom({ plugin: 'code-companion', key: 'bilan' } as const, BILAN_VIDE, { shape: 'bilan-1' })
const tableau = atom({ plugin: 'code-companion', key: 'tableau' } as const, TABLEAU_DE_BASE, { shape: 'tableau-1' })
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const records = atom({ plugin: 'code-companion', key: 'records' } as const, {}, { shape: 'records-1' })
const avis = atom({ plugin: 'code-companion', key: 'avis' } as const, { n: 0, texte: '' }, { shape: 'avis-1' })

/** Les infos qui lisent le bilan du jour, et celles qui demandent de relire la discussion depuis son début. */
const DU_BILAN = ['travail', 'messages', 'jetons', 'cout', 'minuteur', 'serie', 'heure']
const DE_LA_DISCUSSION = ['outils', 'fichiers', 'taches']
/** La minuterie commune passe toutes les 20 s ; le bilan attend 3 passages, les records 15. */
const BILAN_TOUS_LES = 3
const RECORDS_TOUS_LES = 15
/** Le moteur n'en rend pas plus d'un coup. */
const MESSAGES_MAX = 4096
const DERNIERES = 12

/** Une app plus ancienne peut ne pas savoir répondre : l'info reste alors vide, et rien d'autre ne casse. */
async function essayer<V>(demander: () => Promise<V>, sinon: V): Promise<V> {
  try {
    return await demander()
  } catch {
    return sinon
  }
}

async function montre($: EngineInterface, cles: readonly string[]) {
  return (await read($, reglages)).infos.some(c => cles.includes(c))
}

async function changer($: EngineInterface, change: (s: Suivi) => Partial<Suivi>) {
  await update($, suivi, s => ({ ...s, ...change(s) }))
}

// --- Le bilan du jour, partagé par toutes les discussions.

async function verser($: EngineInterface, a: Ajout) {
  const maintenant = await $.clock.now()
  const fait = await essayer(() => echanger($, 'bilan', lireBilan, b => ajouter(b, a, maintenant)), null)

  if (fait !== null) {
    await update($, bilan, () => fait.apres)
    await progresser($, pasDuBilan(fait.avant, fait.apres, maintenant))
  }
}

export async function relireBilan($: EngineInterface) {
  const lu = lireBilan(await essayer(() => $.store.get('bilan'), undefined))

  if (JSON.stringify(lu) !== JSON.stringify(await read($, bilan))) {
    await update($, bilan, () => lu)
  }
}

export async function effacerBilan($: EngineInterface) {
  await $.store.delete('bilan')
  await update($, bilan, () => BILAN_VIDE)
}

/** Compté pendant la réponse, versé d'un coup à la fin. */
const enAttente = { outils: 0, ecrits: 0, lus: 0, assistants: 0, fichiers: new Set<string>() }
/** Le coût de la discussion déjà versé ; inconnu tant qu'on ne l'a pas lu une première fois. */
let coutVerse: number | undefined

/** Le temps de travail écoulé, jusqu'à maintenant. */
const compte = (t: Suivi['travail'], maintenant: number) => t.ms + (t.depuis > 0 ? Math.max(0, maintenant - t.depuis) : 0)

async function toutVerser($: EngineInterface, plus: Ajout = {}) {
  const maintenant = await $.clock.now()
  const s = await read($, suivi)
  const travailMs = compte(s.travail, maintenant)
  await changer($, () => ({ travail: { depuis: s.travail.depuis > 0 ? maintenant : 0, ms: 0 } }))
  const cout = (await essayer(async () => (await $.session.usage()).cost?.usd, undefined)) ?? s.cout ?? undefined
  // Un total qui a baissé est reparti de zéro, après un /clear.
  const ajoutCout = cout === undefined || coutVerse === undefined ? 0 : cout < coutVerse ? cout : cout - coutVerse
  coutVerse = cout ?? coutVerse
  const { outils, ecrits, lus, assistants } = enAttente
  const fichiers = [...enAttente.fichiers]
  Object.assign(enAttente, { outils: 0, ecrits: 0, lus: 0, assistants: 0 })
  enAttente.fichiers.clear()

  if (travailMs < 1000 && outils + ecrits + lus + assistants + fichiers.length + ajoutCout === 0 && Object.keys(plus).length === 0) {
    return
  }
  await verser($, { travailMs, outils, ecrits, lus, assistants, cout: ajoutCout, fichiers, projet: (await projetActuel($)).nom, ...plus })
}

// --- Ce que `register.tsx` signale.

/** Un message de la personne. Elle regarde donc cette discussion : la taille et les formes choisies ailleurs arrivent ici. */
export async function noterMessage($: EngineInterface) {
  await relireTableau($)
  await changer($, s => ({ messages: s.messages + 1 }))
  await verser($, { messages: 1, discussion: empreinte(await essayer(() => $.session.id(), '')) })
}

type Mesure = {
  context?: { tokens?: number; window?: number; percent?: number }
  cost?: { usd: number }
  promptCache?: { isWarm: boolean; expiresAt?: number; ttl: '5m' | '1h' }
}

const CACHES_MS = { '5m': 5 * 60_000, '1h': 3_600_000 }

/** La place prise, le coût et le cache, chaque fois que le moteur les mesure. */
export async function noterMesure($: EngineInterface, m: Mesure) {
  const { tokens, window, percent } = m.context ?? {}
  const neuf: Partial<Suivi> = {
    // Juste après un résumé, le moteur ne sait pas encore la nouvelle taille.
    contexte: tokens === undefined || window === undefined || window <= 0 ? null : { jetons: tokens, fenetre: window, pourcent: percent ?? Math.round((100 * tokens) / window) },
    cache: m.promptCache?.expiresAt === undefined ? null : { fin: m.promptCache.expiresAt, dureeMs: CACHES_MS[m.promptCache.ttl] },
    ...(m.cost !== undefined && { cout: m.cost.usd }),
  }
  const avant = await read($, suivi)

  if ((Object.keys(neuf) as (keyof Suivi)[]).some(k => JSON.stringify(neuf[k]) !== JSON.stringify(avant[k]))) {
    await changer($, () => neuf)
  }
}

/** Au travail, en attente, ou fini. */
export async function noterEtat($: EngineInterface, etat: 'busy' | 'waiting' | 'idle') {
  const maintenant = await $.clock.now()
  await changer($, s => ({ travail: { depuis: etat === 'busy' ? maintenant : 0, ms: compte(s.travail, maintenant) } }))

  if (etat === 'idle') {
    await changer($, () => ({ debut: 0 }))
    await toutVerser($)
  }
}

export async function noterModele($: EngineInterface, modele: string) {
  if (modele !== (await read($, suivi)).modele) {
    await changer($, () => ({ modele }))
  }
}

type Fichier = Suivi['fichiers'][number]

/** Les lignes ajoutées et retirées, d'après le résultat de l'outil. */
export function lignesDe(resultat: unknown): { plus: number; moins: number } {
  const r = (typeof resultat === 'object' && resultat !== null ? resultat : {}) as { type?: unknown; content?: unknown; structuredPatch?: unknown }
  const morceaux = (Array.isArray(r.structuredPatch) ? r.structuredPatch : []) as { lines?: unknown }[]
  const lignes = morceaux.flatMap(m => (Array.isArray(m?.lines) ? (m.lines as unknown[]).map(String) : []))

  // Un fichier tout neuf n'a pas de différence à montrer : toutes ses lignes sont nouvelles.
  return r.type === 'create' && typeof r.content === 'string' && lignes.length === 0
    ? { plus: r.content === '' ? 0 : r.content.replace(/\n$/, '').split('\n').length, moins: 0 }
    : { plus: lignes.filter(l => l.startsWith('+')).length, moins: lignes.filter(l => l.startsWith('-')).length }
}

const nomDe = (chemin: string) => chemin.split(/[\\/]/).at(-1) ?? chemin

/** Le dernier fichier touché passe devant. */
export function avecFichier(fichiers: readonly Fichier[], nom: string, resultat: unknown): Fichier[] {
  const { plus, moins } = lignesDe(resultat)
  const avant = fichiers.find(f => f.nom === nom) ?? { nom, plus: 0, moins: 0 }

  return [{ nom, plus: avant.plus + plus, moins: avant.moins + moins }, ...fichiers.filter(f => f.nom !== nom)]
}

const cheminDe = (outil: string, entree: Record<string, unknown>) =>
  outil === 'Edit' || outil === 'Write' ? String(entree.file_path ?? '') : outil === 'NotebookEdit' ? String(entree.notebook_path ?? '') : ''

const ETATS_TACHE: Record<string, Suivi['taches'][number]['etat']> = { pending: 'attente', in_progress: 'cours', completed: 'fait' }

/** La liste de tâches après cet outil : celle du moteur, ou celle que l'app de bureau montre. Inchangée pour un autre outil. */
export function avecTaches(taches: Suivi['taches'], outil: string, entree: Record<string, unknown>, resultat: unknown): Suivi['taches'] {
  const liste = (v: unknown) =>
    (Array.isArray(v) ? (v as Record<string, unknown>[]) : []).map((x, i) => ({ id: String(i), nom: String(x.content ?? ''), etat: ETATS_TACHE[String(x.status)] ?? 'attente' }))

  if (outil === 'TodoWrite') {
    return liste(entree.todos)
  }

  if (outil === 'TaskCreate') {
    const id = (resultat as { task?: { id?: unknown } } | undefined)?.task?.id

    return [...taches, { id: String(id ?? `n${taches.length}`), nom: String(entree.subject ?? ''), etat: 'attente' }]
  }

  if (outil === 'TaskUpdate') {
    const id = String(entree.taskId)

    return entree.status === 'deleted'
      ? taches.filter(t => t.id !== id)
      : taches.map(t => (t.id === id ? { ...t, nom: typeof entree.subject === 'string' ? entree.subject : t.nom, etat: ETATS_TACHE[String(entree.status)] ?? t.etat } : t))
  }

  if (/__update_plan$/.test(outil)) {
    const faits = Array.isArray(entree.done) ? entree.done.map(Number) : []
    const suite = Array.isArray(entree.items) ? liste(entree.items) : taches.map((t, i) => (faits.includes(i + 1) || (entree.advance === true && t.etat === 'cours') ? { ...t, etat: 'fait' as const } : t))
    const prochaine = typeof entree.start === 'number' ? entree.start - 1 : entree.advance === true ? suite.findIndex(t => t.etat === 'attente') : -1

    return suite.map((t, i) => (i === prochaine ? { ...t, etat: 'cours' } : t))
  }

  return /__wrap_up$/.test(outil) ? taches.map(t => ({ ...t, etat: 'fait' })) : taches
}

/** Les appels d'outils déjà comptés : en relisant la discussion, on peut retomber sur celui qui vient de passer. */
const comptes = new Set<string>()

/** Un outil qui vient de servir, dans la discussion elle-même. */
export async function noterOutil($: EngineInterface, outil: string, entree: Record<string, unknown>, resultat: unknown) {
  const id = entree.tool_use_id

  if (typeof id === 'string') {
    if (comptes.has(id)) {
      return
    }
    comptes.add(id)
  }
  enAttente.outils += 1
  const chemin = cheminDe(outil, entree)

  if (chemin !== '') {
    enAttente.fichiers.add(empreinte(chemin))
  }
  await changer($, s => ({
    outils: { ...s.outils, [outil]: (s.outils[outil] ?? 0) + 1 },
    ...(chemin !== '' && { fichiers: avecFichier(s.fichiers, nomDe(chemin), resultat) }),
    taches: avecTaches(s.taches, outil, entree, resultat),
  }))
}

type Reponse = {
  agentId?: string
  durationMs: number
  isAborted: boolean
  usage?: { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number }
}

/** La fin d'une réponse, ou celle d'un assistant. */
export async function noterReponse($: EngineInterface, e: Reponse) {
  const u = e.usage
  const ecrits = u?.output_tokens ?? 0
  const lus = u === undefined ? 0 : u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens
  enAttente.ecrits += ecrits
  enAttente.lus += lus

  if (e.agentId !== undefined) {
    await relireAssistants($, e.agentId)

    return
  }
  await changer($, s => ({
    debut: 0,
    reponses: [...s.reponses, { ms: e.durationMs, ecrits }].slice(-DERNIERES),
    totaux: { nombre: s.totaux.nombre + 1, ms: s.totaux.ms + e.durationMs, longueMs: Math.max(s.totaux.longueMs, e.durationMs), ecrits: s.totaux.ecrits + ecrits, lus: s.totaux.lus + lus },
  }))
  await toutVerser($, { reponses: 1, longueMs: e.durationMs })
  await relireGit($)
}

// --- Ce qu'on va chercher, seulement quand c'est affiché.

async function relireAssistants($: EngineInterface, parti = '') {
  if (!(await montre($, ['assistants']))) {
    return
  }
  const liste = await essayer(() => $.agent.list(), [])
  const actifs = liste.filter(a => a.id !== parti && (a.status === 'running' || a.status === 'pending' || a.status === 'waiting')).map(a => ({ id: a.id, nom: a.description, debut: a.startTime }))

  if (JSON.stringify(actifs) !== JSON.stringify((await read($, suivi)).assistants)) {
    await changer($, () => ({ assistants: actifs }))
  }
}

async function relireGit($: EngineInterface) {
  if (!(await montre($, ['git']))) {
    return
  }
  const copie = await essayer(async () => $.vcs.detect({ path: await $.session.cwd() }), null)
  const ecart = copie === null ? null : await essayer(() => $.vcs.diff({ path: copie.root, vcs: copie.vcs, base: 'head', isStatOnly: true }), null)
  const fichiers = ecart?.files
  const git =
    copie === null || fichiers === undefined
      ? null
      : { branche: copie.branch ?? '', plus: fichiers.reduce((n, f) => n + f.added, 0), moins: fichiers.reduce((n, f) => n + f.removed, 0), fichiers: fichiers.map(f => nomDe(f.path)) }

  if (JSON.stringify(git) !== JSON.stringify((await read($, suivi)).git)) {
    await changer($, () => ({ git }))
  }
}

/** Ce qui remplit sa mémoire : une estimation du moteur, faite sur place. */
async function relireContenu($: EngineInterface) {
  const detail = await essayer(async () => (await $.session.usage({ breakdown: 'summary' })).context.breakdown, undefined)
  const contenu = (detail?.categories ?? []).flatMap(c => (c.kind === 'used' && c.id !== undefined && c.tokens > 0 ? [{ cle: c.id as string, jetons: c.tokens }] : [])).sort((a, b) => b.jetons - a.jetons)
  await changer($, () => ({ contenu }))
}

let estRelue = false

/** Relit la discussion depuis son début, une seule fois, pour compter aussi ce qui s'y est passé avant aujourd'hui. */
async function completer($: EngineInterface) {
  if (estRelue || !(await montre($, DE_LA_DISCUSSION))) {
    return
  }
  // Même ratée : on ne redemande pas toute une discussion toutes les 20 secondes.
  estRelue = true
  const lignes = await essayer(async () => $.session.messages(), null)

  if (lignes === null || 'deny' in lignes) {
    return
  }
  const outils: Suivi['outils'] = {}
  let fichiers: Suivi['fichiers'] = []
  let taches: Suivi['taches'] = []

  for (const u of lignes.flatMap(l => l.toolUses ?? [])) {
    // Encore en route : il sera compté en arrivant.
    if (u.text === undefined && u.result === undefined) {
      continue
    }
    comptes.add(u.tool_use_id)
    outils[u.tool] = (outils[u.tool] ?? 0) + 1
    const chemin = u.isError === true ? '' : cheminDe(u.tool, u.input)
    fichiers = chemin === '' ? fichiers : avecFichier(fichiers, nomDe(chemin), u.result)
    taches = avecTaches(taches, u.tool, u.input, u.result)
  }
  await changer($, () => ({ outils, fichiers, taches, estPartiel: lignes.length >= MESSAGES_MAX }))
}

// --- Les réglages du tableau, le minuteur et les objectifs.

let reveil: { cancel: () => void } | undefined
let armePour = 0
/** Combien de fois il avait sonné la dernière fois qu'on a regardé ; inconnu au départ, pour ne pas annoncer du passé. */
let sonneries: number | undefined

async function recevoirTableau($: EngineInterface, t: Tableau, estLePremier = false) {
  if (JSON.stringify(t) !== JSON.stringify(await read($, tableau))) {
    await update($, tableau, () => t)
  }
  const { minuteur: m } = t

  if (sonneries !== undefined && m.sonneries > sonneries) {
    await annoncer($, m.phase === 'pause' ? 'pause' : 'reprise', estLePremier)
  }
  sonneries = m.sonneries
  const fin = tourne(m) ? m.fin : 0

  if (fin !== armePour) {
    reveil?.cancel()
    armePour = fin
    reveil = fin === 0 ? undefined : $.clock.after(Math.max(0, fin - (await $.clock.now())), () => faireSonner($))
  }
}

/** Répond `true` quand c'est cette discussion-ci qui vient de faire sonner le minuteur. */
async function changerTableau($: EngineInterface, change: (t: Tableau) => Tableau) {
  const fait = await echanger($, 'tableau', lireTableau, change)
  const aSonne = fait !== null && fait.apres.minuteur.sonneries > fait.avant.minuteur.sonneries

  if (fait !== null) {
    await recevoirTableau($, fait.apres, aSonne)
  }

  return aSonne
}

export async function relireTableau($: EngineInterface) {
  await recevoirTableau($, lireTableau(await essayer(() => $.store.get('tableau'), undefined)))
}

export async function reglerTableau($: EngineInterface, change: Partial<Pick<Tableau, 'taille' | 'rythme' | 'formes'>>) {
  await changerTableau($, t => ({ ...t, ...change, formes: { ...t.formes, ...change.formes } }))
}

/** C'est l'heure. La première discussion à l'écrire fait le bruit ; les autres le disent sans rien ajouter. */
async function faireSonner($: EngineInterface) {
  armePour = 0
  const maintenant = await $.clock.now()
  const travaillait = (await read($, tableau)).minuteur.phase === 'travail'
  const aSonne = await changerTableau($, t => {
    const minuteur = sonner(t.minuteur, t.rythme, maintenant)

    return minuteur === t.minuteur ? t : { ...t, minuteur }
  })

  if (aSonne && travaillait) {
    await verser($, { tours: 1 })
  }
}

const dits: string[] = []

async function annoncer($: EngineInterface, quoi: keyof typeof ANNONCES, estLePremier: boolean) {
  const phrases = ANNONCES[quoi].filter(p => !dits.includes(p))
  const modele = phrases[Math.floor(Math.random() * phrases.length)] ?? ANNONCES[quoi][0]
  dits.push(modele)
  dits.splice(0, dits.length - 3)
  const texte = (await trActuel($))(modele)
  const { bot, parole } = await read($, reglages)
  await update($, avis, a => ({ n: a.n + 1, texte, pose: 'fini' as const }))

  if (!estLePremier) {
    return
  }
  await bruiter($, quoi === 'bravo' ? 'gagne' : 'point')

  // Personne pour le dire à voix haute : il est éteint, muet, ou c'est un petit.
  if (!bot || parole === 'muet' || (await famille($)).estMuet) {
    $.ui.toast(texte)
  }

  if (quoi !== 'bravo') {
    // En pause, on est rarement devant l'app : l'ordinateur prévient aussi.
    await essayer(async () => void (await $.ui.notify(texte, { title: (await trActuel($))('Minuteur'), key: 'minuteur' })), undefined)
  }
}

export async function ajouterObjectif($: EngineInterface, texte: string) {
  const propre = texte.replace(/\s+/g, ' ').trim().slice(0, 80)
  const jour = cleJour(await $.clock.now())

  if (propre !== '') {
    await changerTableau($, t => {
      const o = objectifsDu(t.objectifs, jour)

      return o.liste.length >= OBJECTIFS_MAX ? t : { ...t, objectifs: { jour, liste: [...o.liste, { texte: propre, estFait: false }] } }
    })
  }
}

export async function retirerObjectif($: EngineInterface, rang: number) {
  const jour = cleJour(await $.clock.now())
  await changerTableau($, t => ({ ...t, objectifs: { jour, liste: objectifsDu(t.objectifs, jour).liste.filter((_, i) => i !== rang) } }))
}

export async function cocherObjectif($: EngineInterface, rang: number) {
  const jour = cleJour(await $.clock.now())
  const estFini = (t: Tableau) => t.objectifs.liste.length > 0 && t.objectifs.liste.every(o => o.estFait)
  const etaitFini = estFini(await read($, tableau))
  await changerTableau($, t => ({ ...t, objectifs: { jour, liste: objectifsDu(t.objectifs, jour).liste.map((o, i) => (i === rang ? { ...o, estFait: !o.estFait } : o)) } }))

  if (!etaitFini && estFini(await read($, tableau))) {
    await annoncer($, 'bravo', true)
  }
}

/** Ce que les jauges demandent quand on clique dedans : voir `actions`, dans `mesures.ts`. */
export async function demanderAuTableau($: EngineInterface, demande: unknown) {
  const { minuteur, objectif, voir } = (typeof demande === 'object' && demande !== null ? demande : {}) as Record<string, unknown>

  if (estGesteMinuteur(minuteur)) {
    const maintenant = await $.clock.now()
    await changerTableau($, t => ({ ...t, minuteur: toucher(t.minuteur, minuteur, t.rythme, maintenant) }))
  }

  if (typeof objectif === 'number') {
    await cocherObjectif($, objectif)
  }

  if (voir === 'contexte') {
    await relireContenu($)
  } else if (voir === 'git') {
    await relireGit($)
  }
}

/** Les meilleurs scores ; la salle de jeux les relit aussi, mais seulement quand on l'ouvre. */
async function relireRecords($: EngineInterface) {
  const gardes = await essayer(() => $.store.get('records'), undefined)
  const lus = Object.fromEntries(Object.entries(typeof gardes === 'object' && gardes !== null ? gardes : {}).filter(([jeu, score]) => estJeu(jeu) && typeof score === 'number'))

  if (JSON.stringify(lus) !== JSON.stringify(await read($, records))) {
    await update($, records, () => lus)
  }
}

/** Les infos dont on est allé chercher les chiffres. */
let servies = ''

/** Va chercher ce que les infos affichées demandent ; rien pour celles qui sont éteintes. */
export async function rafraichir($: EngineInterface) {
  servies = (await read($, reglages)).infos.join()
  await relireTableau($)
  await completer($)
  await relireAssistants($)
  await relireGit($)

  if (await montre($, DU_BILAN)) {
    await relireBilan($)
  }

  if (await montre($, ['records'])) {
    await relireRecords($)
  }
}

let passages = 0

/**
 * Ce qui a pu changer dans une autre discussion : c'est le seul motif de regarder l'heure tourner, tout le reste vient
 * des événements. Appelé par la minuterie commune de `register.tsx` ; ne lit que le magasin, et rien pour une info éteinte.
 */
export async function suivreLesAutres($: EngineInterface) {
  passages += 1

  // Une info vient d'être allumée depuis une autre discussion.
  if ((await read($, reglages)).infos.join() !== servies) {
    await rafraichir($)

    return
  }

  if (await montre($, ['minuteur', 'objectifs'])) {
    await relireTableau($)
  }

  if (passages % BILAN_TOUS_LES === 0 && (await montre($, DU_BILAN))) {
    await relireBilan($)
  }

  if (passages % RECORDS_TOUS_LES === 0 && (await montre($, ['records']))) {
    await relireRecords($)
  }
}

/** À l'ouverture de la discussion, et après chaque rechargement du mod. */
export async function commencerTableau($: EngineInterface) {
  estRelue = false
  comptes.clear()
  const usage = await essayer(async () => $.session.usage(), undefined)
  coutVerse = usage?.cost?.usd
  const debut: Suivi = { ...SUIVI_VIDE, messages: await essayer(() => $.session.turns(), 0), modele: await essayer(() => $.session.model(), '') }
  await update($, suivi, () => debut)

  if (usage !== undefined) {
    await noterMesure($, usage)
  }
  await rafraichir($)
}

/** Les événements que personne d'autre n'écoute ; le moteur n'en veut qu'une écoute chacun. */
export function suivreTableau(on: On) {
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const maintenant = await $.clock.now()
      await changer($, () => ({ debut: maintenant }))
    }

    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const resultat = await next(e)

    if (resultat.deny === undefined) {
      enAttente.assistants += 1
      await relireAssistants($)
    }

    return resultat
  })
}
