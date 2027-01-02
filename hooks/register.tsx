import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Avis, Geste, Humeur, Limites } from '../types'
import { estAmbiance, sceneDe } from './ambiances'
import { AVENTURE_VIDE, estGesteDuJeu, ouvertsDe, pasDeLaPartie, pasDeLOutil, pasDuMessage, progressionDe } from './aventure'
import { estBruit } from './bruits'
import { bruiter, cacher, cleSeance, estPortee, famille, garderRecord, habiller, langueActuelle, mettre, oublierTheme, ouvrirSalle, PANNEAU, partagerCouleurs, persoActuel, projetActuel, regler, relireCaches, relireLignee, relirePerso, relireReglages, relireThemes, SALLE, themeActuel, trActuel } from './etat'
import { demanderPetits, LARGE, SEUL } from './famille'
import { estGadget } from './gadgets'
import { estJeu, NOMS as NOMS_JEUX } from './jeux'
import './langues/anglais'
import { langueSysteme, type Parlee, traducteur } from './langues'
import { decorLeger } from './legerete'
import { jauges } from './limites'
import { dureeLecture, LIGNES_MAX, VOL_MS } from './marche'
import { disposer } from './mesures'
import { largeurMax } from './rangement'
import { dessinerPanneau, ouvrirPanneau } from './panneau'
import { accueillir, estNouveauIci } from './panneau-accueil'
import { avisSur, detailDe } from './paroles'
import { AUCUN } from './projets'
import { changementEffort, effortDe, estForte, type Genre, genreDe, momentDe, reagirA, seuilFranchi } from './reactions'
import { commencerJeu, compter, ouvertsActuels, porterSur, progresser, rangerNeufs, suivreLeJeu } from './progres'
import { reprendre as reprendreSauvegarde, sauvegarder } from './sauvegarde'
import { choisirScene } from './scenes'
import { DE_BASE, FORME_REGLAGES, TAILLES } from './reglages'
import { lireSeance } from './seances'
import { commencerTableau, demanderAuTableau, lignesDe, noterEtat, noterMessage, noterMesure, noterModele, noterOutil, noterReponse, suivreLesAutres, suivreTableau } from './suivi'
import { diagnostiquer, noterPlace } from './diagnostic'
import { dessinsPrets, oublierPanne, secourir } from './secours'
import { reglerTelephone, suivreTelephone } from './telephone'
import { estTemperament } from './temperaments'
import { commandeVoix } from './voix'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const choix = atom({ plugin: 'code-companion', key: 'choix' } as const, null)
const portee = atom({ plugin: 'code-companion', key: 'portee' } as const, 'tous')
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const records = atom({ plugin: 'code-companion', key: 'records' } as const, {}, { shape: 'records-1' })
const nom = atom({ plugin: 'code-companion', key: 'nom' } as const, '')
const dossier = atom({ plugin: 'code-companion', key: 'dossier' } as const, '')
const humeur = atom({ plugin: 'code-companion', key: 'humeur' } as const, 'repos')
const geste = atom({ plugin: 'code-companion', key: 'geste' } as const, 'pense')
const effort = atom({ plugin: 'code-companion', key: 'effort' } as const, null)
const detail = atom({ plugin: 'code-companion', key: 'detail' } as const, '')
const avis = atom({ plugin: 'code-companion', key: 'avis' } as const, { n: 0, texte: '' }, { shape: 'avis-1' })
const bulle = atom({ plugin: 'code-companion', key: 'bulle' } as const, null)
const petits = atom({ plugin: 'code-companion', key: 'petits' } as const, [], { shape: 'petits-1' })
const limites = atom({ plugin: 'code-companion', key: 'limites' } as const, { quand: 0, liste: [] }, { shape: 'limites-1' })
const heure = atom({ plugin: 'code-companion', key: 'heure' } as const, 0)
const salle = atom({ plugin: 'code-companion', key: 'salle' } as const, null)
/** Ceux qu'un clic droit a renvoyés, jusqu'à ce qu'on les rappelle depuis le menu. */
const caches = atom({ plugin: 'code-companion', key: 'caches' } as const, [], { shape: 'caches-1' })
const arrives = atom({ plugin: 'code-companion', key: 'arrives' } as const, [], { shape: 'arrives-1' })
const scene = atom({ plugin: 'code-companion', key: 'scene' } as const, { n: 0, cle: '', petit: '' }, { shape: 'scene-1' })
const systeme = atom({ plugin: 'code-companion', key: 'systeme' } as const, 'fr')
const aVuMenu = atom({ plugin: 'code-companion', key: 'aVuMenu' } as const, false)
const aventure = atom({ plugin: 'code-companion', key: 'aventure' } as const, AVENTURE_VIDE, { shape: 'aventure-2' })
const fete = atom({ plugin: 'code-companion', key: 'fete' } as const, { n: 0, objet: '' }, { shape: 'fete-1' })
const menuOuvert = atom({ plugin: 'code-companion', key: 'menuOuvert' } as const, false)
const derniersObjets = atom({ plugin: 'code-companion', key: 'derniersObjets' } as const, [], { shape: 'derniers-objets-1' })

const accueil = atom({ plugin: 'code-companion', key: 'accueil' } as const, 0)

const RECU_MS = 2500
const SAUT_MS = 900
/** Il paraît dans la bulle juste avant la fin du vol. */
const ARRIVEE_MS = VOL_MS * 0.7
/** L'ancienne tuile était un panneau, que l'app ouvre désormais sur le côté. */
const ANCIENNE_TUILE = 'tuile'
const DODO_MS = 5 * 60_000
/** Pour qui dicte ses messages, et l'a dit dans son fichier personnel. */
const noteOrale = (projets: readonly string[], tr: ReturnType<typeof traducteur>) =>
  [
    tr('Ce message a sans doute été dicté à la voix : la ponctuation et certains mots peuvent être mal transcrits, surtout les noms propres.'),
    ...(projets.length === 0 ? [] : [tr('Les projets de la personne s’appellent {noms}.', { noms: projets.map(p => tr('« {phrase} »', { phrase: p })).join(', ') })]),
    tr('Comprends l’intention, et ne demande une précision que si l’erreur change vraiment la demande.'),
  ].join(' ')
const LONG_MS = 120_000


/** Relit le nom de cette discussion, qui peut arriver tard ou changer. */
async function relireSeance($: EngineInterface) {
  const lu = (await lireSeance($, await $.session.id()))?.nom ?? ''

  if (lu !== '' && lu !== (await read($, nom))) {
    await update($, nom, () => lu)
    await habiller($)
  }
}

const estLimites = (v: unknown): v is Limites =>
  typeof v === 'object' && v !== null && typeof (v as Limites).quand === 'number' && Array.isArray((v as Limites).liste)

const paliers = new Map<string, number>()

/** Il s'inquiète quand une jauge passe un seuil, et souffle quand elle repart de zéro. */
async function surveillerLimites($: EngineInterface) {
  for (const j of jauges((await read($, limites)).liste, await $.clock.now())) {
    const genre = j.valeur === '–' ? null : seuilFranchi(paliers, j.nom, j.pourcent)

    if (genre !== null) {
      await reagir($, genre, { nom: (await trActuel($))(j.nom) })
    }
  }
}

/** Les limites valent pour tout le compte : la discussion qui vient de travailler les partage aux autres. */
async function partagerLimites($: EngineInterface, liste: Limites['liste']) {
  if (liste.length > 0) {
    const neuves = { quand: await $.clock.now(), liste: liste.map(l => ({ ...l })) }
    await update($, limites, () => neuves)
    await $.store.set('limites', neuves)
    await surveillerLimites($)
  }
}

async function relireLimites($: EngineInterface) {
  const partagees = await $.store.get('limites')

  if (estLimites(partagees) && partagees.quand > (await read($, limites)).quand) {
    await update($, limites, () => partagees)
    await surveillerLimites($)
  }

  if ((await read($, limites)).quand === 0) {
    await partagerLimites($, (await $.session.usage()).rateLimits)
  }
  const minute = Math.floor((await $.clock.now()) / 60_000) * 60_000

  if (minute !== (await read($, heure))) {
    await update($, heure, () => minute)
  }
}

const devenir = async ($: EngineInterface, h: Humeur) => {
  if ((await read($, humeur)) !== h) {
    await update($, humeur, () => h)
  }
}

const avisRecents: string[] = []

/** Le temps qu'il se tait entre deux petites réactions, pour rester drôle. */
const SILENCE_MS = 45_000
let derniereRemarque = Number.NEGATIVE_INFINITY

async function remarquer($: EngineInterface, { modele, ...remarque }: Omit<Avis, 'n'> & { modele: string }) {
  avisRecents.push(modele)
  avisRecents.splice(0, avisRecents.length - 8)
  derniereRemarque = await $.clock.now()
  await update($, avis, a => ({ n: a.n + 1, ...remarque }))
}

/** Il réagit à ce qui vient d'arriver. Tout est tiré de listes : rien n'est demandé au modèle. */
async function reagir($: EngineInterface, genre: Genre, mots: Record<string, string> = {}) {
  if (estForte(genre) || (await $.clock.now()) - derniereRemarque > SILENCE_MS) {
    await remarquer($, reagirA(genre, { projet: (await projetActuel($)).nom, ...mots }, avisRecents, Math.random, (await read($, reglages)).temperament, await langueActuelle($)))
  }
}

const cleArrives = async ($: EngineInterface) => `petits-arrives:${await $.session.id()}`

/** Retient qui est déjà arrivé, même si l'app ferme la discussion entre-temps. */
async function retenirArrives($: EngineInterface, ids: string[]) {
  if (ids.join() === (await read($, arrives)).join()) {
    return
  }
  await update($, arrives, () => ids)
  await (ids.length === 0 ? $.store.delete(await cleArrives($)) : $.store.set(await cleArrives($), ids))
}

const connus = new Set<string>()

/** Regarde où en sont les sous-discussions, et commente ce qui vient de changer. */
async function relirePetits($: EngineInterface, estAuDebut = false) {
  const avant = await read($, petits)
  const apres = await demanderPetits($, avant)

  if (JSON.stringify(apres) === JSON.stringify(avant)) {
    return
  }
  const renvoyes = await read($, caches)
  const partis = avant.filter(a => !renvoyes.includes(a.id) && apres.every(p => p.id !== a.id))
  const adieu = partis[0] === undefined || estAuDebut ? undefined : choisirScene((await read($, reglages)).temperament, (await read($, scene)).cle, Math.random)

  if (adieu !== undefined) {
    // Avant la liste : le petit doit savoir quelle scène jouer au moment où il s'en va.
    await update($, scene, s => ({ n: s.n + 1, cle: adieu.cle, petit: partis[0]?.id ?? '' }))
  }
  await update($, petits, () => apres)
  await retenirArrives($, (await read($, arrives)).filter(id => apres.some(p => p.id === id)))
  await partagerCouleurs($)
  // Un petit qui se remet au travail revient, mais ce n'est plus un nouveau.
  const combien = apres.filter(p => !connus.has(p.id)).length
  apres.forEach(p => connus.add(p.id))

  if (estAuDebut) {
    return
  }
  compter({ plus: { petits: combien } })
  const attend = (liste: typeof avant) => liste.filter(p => p.etat === 'attente' && !renvoyes.includes(p.id)).map(p => p.id)
  const dejaLa = attend(avant)
  const genre = attend(apres).some(id => !dejaLa.includes(id)) ? 'petitAttend' : combien > 0 ? 'petitArrive' : partis.length > 0 ? 'petitFini' : null

  if (genre !== null) {
    await reagir($, genre)
  }
}

const ABSENCE_MS = 4 * 3_600_000
const envois: number[] = []

/** Ce que le moment a de particulier : ton retour, des messages en rafale, l'heure ou la date, une fois par jour. */
async function momentActuel($: EngineInterface): Promise<Genre | null> {
  const maintenant = await $.clock.now()
  const dernier = await $.store.get('dernierMessage')
  await $.store.set('dernierMessage', maintenant)
  envois.push(maintenant)
  envois.splice(0, envois.length - 4)
  const d = new Date(maintenant)
  const genre = momentDe(d)
  const marque = `${genre} ${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

  if (genre !== null && (await $.store.get('moment')) !== marque) {
    await $.store.set('moment', marque)

    return genre
  }

  if (typeof dernier === 'number' && maintenant - dernier > ABSENCE_MS) {
    return 'revoila'
  }

  if (envois.length === 4 && maintenant - (envois[0] ?? 0) < 120_000) {
    envois.length = 0

    return 'rafale'
  }

  return null
}

/** Ce que le prochain message lu lui inspire, si le moment s'y prête. */
let moment: Genre | null = null

/** Sa petite remarque sur le message. */
async function juger($: EngineInterface, texte: string, estEnAttente = false, aImage = false) {
  const genre = estEnAttente ? null : moment

  if (genre !== null) {
    moment = null
    await reagir($, genre)
    return
  }
  const modele = avisSur(texte, avisRecents, Math.random, estEnAttente, aImage, (await read($, reglages)).temperament)
  await remarquer($, { modele, texte: (await trActuel($))(modele) })
}

/** Le bot quitte la barre, lit la bulle, puis revient. */
async function visiter($: EngineInterface, id: string, texte: string) {
  if (!(await read($, reglages)).bot) {
    await reprendre($)
    return
  }
  await devenir($, 'recu')
  $.clock.after(SAUT_MS, async () => {
    await update($, bulle, () => id)
    $.clock.after(ARRIVEE_MS + dureeLecture(texte), async () => {
      // Un nouveau message a pu l'appeler ailleurs entre-temps.
      if ((await read($, bulle)) !== id) {
        return
      }
      await juger($, texte)
      await update($, bulle, () => null)
      await reprendre($)
    })
  })
}

function lireBulle($: EngineInterface, id: string, texte: string) {
  bullesNeuves.delete(id)
  bullesLues.set(id, texte)
  $.clock.after(0, () => visiter($, id, texte))
}

/** Le texte sans ce qui s'entend mal : code, liens, signes de mise en forme. */
export const pourLaVoix = (texte: string, langue: Parlee = 'fr') =>
  texte
    .replace(/```[\s\S]*?```/g, ` ${traducteur(langue)('(un bloc de code)')} `)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*\|?[-:| ]+\|\s*$/gm, '')
    .replace(/[*_`#>|]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, 4000)

let voix: { estCoupee: boolean; couper: () => void } | undefined
let passage = 0
let etat: 'busy' | 'waiting' | 'idle' = 'idle'
/** Les messages envoyés dont on attend la bulle. */
const aLire: string[] = []
/** Les bulles affichées il y a un instant, sans qu'on les attende. */
const bullesNeuves = new Map<string, string>()
const enClair = (texte: string) => texte.replace(/\s+/g, ' ').trim()
const bullesVues = new Set<string>()
const bullesLues = new Map<string, string>()

const GESTES: Record<string, Geste> = {
  Read: 'cherche',
  Grep: 'cherche',
  Glob: 'cherche',
  WebSearch: 'cherche',
  WebFetch: 'cherche',
  Edit: 'ecrit',
  Write: 'ecrit',
  NotebookEdit: 'ecrit',
  Bash: 'commande',
  PowerShell: 'commande',
}

/** L'humeur que donne l'état de la discussion, une fois le message lu. */
const reprendre = ($: EngineInterface) =>
  devenir($, etat === 'busy' ? 'travail' : etat === 'waiting' ? 'attente' : 'fini')

let dit = ''

/** Ce dont se plaint la voix de Windows ; vide si tout s'est bien passé. */
async function plainteDe(parole: ReturnType<EngineInterface['process']['spawn']>) {
  let plainte = ''

  for await (const { stream, text } of parole) {
    plainte += stream === 'stderr' ? text : ''
  }

  return plainte
}

async function suivreParole($: EngineInterface, parole: Promise<unknown>, moi: NonNullable<typeof voix>) {
  let plainte = ''
  try {
    const fin = await parole
    plainte = typeof fin === 'string' ? fin : ''
  } catch (erreur) {
    plainte = erreur instanceof Error ? erreur.message : String(erreur)
  }

  if (plainte.trim() !== '' && !moi.estCoupee) {
    $.ui.toast((await trActuel($))('Lecture impossible : {raison}', { raison: plainte.trim().slice(0, 160) }))
  }

  if (voix === moi) {
    voix = undefined
  }
}

async function lireAVoixHaute($: EngineInterface) {
  if (voix !== undefined) {
    voix.couper()

    return
  }

  if (dit === '') {
    const lignes = await $.session.messages()
    dit = 'deny' in lignes ? '' : (lignes.filter(l => l.role === 'assistant' && l.text.trim() !== '').at(-1)?.text ?? '')
  }

  if (dit === '') {
    $.ui.toast((await trActuel($))('Il n’y a pas encore de réponse à lire.'))

    return
  }
  await dire($, dit)
}

async function dire($: EngineInterface, texte: string) {
  compter({ plus: { lectures: 1 } })
  const langue = await langueActuelle($)
  voix?.couper()
  const aLire = pourLaVoix(texte, langue)

  if ((await $.env.get('OS')) !== 'Windows_NT') {
    // Ailleurs, l'app a déjà une voix.
    const arret = new AbortController()
    const elle = {
      estCoupee: false,
      couper: () => {
        elle.estCoupee = true
        arret.abort()
      },
    }
    voix = elle
    void suivreParole($, $.audio.speak(aLire, { signal: arret.signal }), elle)

    return
  }
  const parole = $.process.spawn({ argv: commandeVoix(langue), input: aLire })
  const moi = {
    estCoupee: false,
    couper: () => {
      moi.estCoupee = true
      void parole.return(undefined as never)
    },
  }
  voix = moi
  // Sans attendre : une lecture dure bien plus qu'un clic.
  void suivreParole($, plainteDe(parole), moi)
}

const LONGTEMPS_MS = 7 * 86_400_000

/** Un projet qu'on n'avait pas ouvert depuis longtemps. */
async function saluerProjet($: EngineInterface) {
  const p = await projetActuel($)

  if (p.cle === AUCUN.cle) {
    return
  }
  const maintenant = await $.clock.now()
  const derniere = await $.store.get(`visite:${p.cle}`)
  await $.store.set(`visite:${p.cle}`, maintenant)

  if (typeof derniere === 'number' && maintenant - derniere > LONGTEMPS_MS) {
    await reagir($, 'retour')
  }
}

const LONGUEURS = [[3 * 60_000, 'long3'], [10 * 60_000, 'long10'], [30 * 60_000, 'long30']] as const
let tache = 0
/** Combien de fois chaque fichier a été modifié pendant cette tâche. */
const modifies = new Map<string, number>()

function commencerTache($: EngineInterface) {
  tache += 1
  const moi = tache
  modifies.clear()

  for (const [ms, genre] of LONGUEURS) {
    $.clock.after(ms, async () => {
      if (moi === tache && etat === 'busy') {
        await reagir($, genre)
      }
    })
  }
}

export const register: Register = on => {
  suivreTableau(on)

  on('session.start', async ($, e, next) => {
    const ordinateur = await langueSysteme($)
    await update($, systeme, () => ordinateur)
    await relirePerso($)
    await oublierPanne($)
    await relireReglages($, true)
    const tr = await trActuel($)
    // Les autres noms sont pour ceux qui écrivent en anglais ; un nom déjà pris ailleurs ferait tout refuser.
    await $.command.register({ name: 'lire', aliases: ['read-aloud'], description: tr('Lire la dernière réponse à voix haute, ou arrêter') })
    await $.command.register({ name: 'jouer', aliases: ['minigames'], description: tr('Ouvrir ou fermer les mini-jeux') })
    await $.command.register({ name: 'reglages', aliases: ['bot-settings'], description: tr('Régler le bot, les bruitages et les messages') })
    await $.command.register({ name: 'telephone', aliases: ['phone-widget'], description: tr('Montrer sur ton iPhone si Claude travaille') })
    await $.command.register({ name: 'bienvenue', aliases: ['welcome-bot'], description: tr('Faire connaissance avec le petit Claude') })
    await $.command.register({ name: 'sauvegarde', aliases: ['bot-backup'], description: tr('Garder tes réglages et tes objectifs dans un fichier, ou les reprendre') })
    await $.command.register({ name: 'diagnostic', aliases: ['bot-checkup'], description: tr('Vérifier ce qui marche, et dire quoi faire sinon') })
    await $.command.register({ name: 'ambiance', description: tr('Choisir le thème de la discussion, du projet ou de tout') })
    await update($, dossier, () => e.cwd)
    const garde = await $.store.get(await cleSeance($))
    await update($, choix, () => (estAmbiance(garde) ? garde : null))
    await update($, humeur, () => 'repos')
    await update($, bulle, () => null)
    oublierTheme()
    await update($, portee, () => 'tous')

    if ((await $.ui.panes()).some(p => p.id === ANCIENNE_TUILE)) {
      await $.ui.close({ id: ANCIENNE_TUILE })
    }

    await ouvrirSalle($, null)
    await relireLignee($, true)
    const vu = (await $.store.get('menu-vu')) === true
    await update($, aVuMenu, () => vu)
    const donnes = await $.store.get('derniers-objets')
    await update($, derniersObjets, () => (Array.isArray(donnes) ? donnes.filter(estGadget) : []))
    await relireThemes($)
    await relireSeance($)
    await habiller($)
    await relireLimites($)
    await commencerTableau($)
    const estNouveau = await estNouveauIci($)
    await commencerJeu($, estNouveau)
    await saluerProjet($)
    await relireCaches($)
    const venus = await $.store.get(await cleArrives($))
    await update($, arrives, () => (Array.isArray(venus) ? venus.filter(id => typeof id === 'string') : []))
    await relireLignee($)
    await relirePetits($, true)

    if (estNouveau) {
      // Le temps que l'app se dessine.
      $.clock.after(4000, async () => {
        if (await accueillir($)) {
          await ouvrirPanneau($, 'accueil')
        }
      })
    }
    let tour = 0
    // Toutes les 4 secondes quand il y a des petits à suivre, 12 quand ça travaille, 60 sinon.
    $.clock.every(4000, async () => {
      tour += 1

      if ((await read($, reglages)).petits && tour % ((await read($, petits)).length > 0 ? 1 : etat === 'busy' ? 3 : 15) === 0) {
        await relirePetits($)
      }
    })
    let lent = 0
    $.clock.every(20_000, async () => {
      lent += 1
      await relireSeance($)
      await relireLimites($)
      await relireThemes($)
      await relireReglages($)
      // Quelques décors suivent l'heure ; rien ne se passe tant que la scène est la même.
      await habiller($)
      await suivreLesAutres($)
      await suivreLeJeu($)
      await suivreTelephone($, etat)

      // D'où vient une discussion ne change presque jamais.
      if (lent % 15 === 0) {
        await relireLignee($)
      }
    })

    return next(e)
  })

  on('command.run', { command: 'lire' }, async $ => {
    const lisait = voix !== undefined
    await lireAVoixHaute($)

    return { text: (await trActuel($))(lisait ? 'Lecture arrêtée.' : 'Je lis la dernière réponse. Retape /lire pour arrêter.') }
  })

  on('prompt.submit', async ($, e, next) => {
    const deLaPersonne = e.origin.kind === 'composer' || e.origin.kind === 'bridge' || e.origin.kind === 'sdk'

    if (!deLaPersonne || e.isMeta || e.command !== undefined) {
      return next(e)
    }
    voix?.couper()
    // Avant toute attente : l'app peut afficher la bulle tout de suite.
    // Redessiner la bulle ferait disparaître ses images : avec une pièce jointe, il reste à sa place.
    const texte = (e.attachments?.length ?? 0) === 0 ? enClair(e.text) : ''

    if (texte !== '') {
      const dejaLa = [...bullesNeuves].find(([, t]) => t === texte)?.[0]

      if (dejaLa === undefined) {
        aLire.push(texte)
        aLire.splice(0, aLire.length - 5)
      } else {
        lireBulle($, dejaLa, texte)
      }
    }
    await update($, bulle, () => null)
    await devenir($, 'recu')
    moment = await momentActuel($)
    compter(pasDuMessage(e.text, (e.attachments ?? []).filter(a => a.type === 'image').length, await $.clock.now()))
    await noterMessage($)
    const aImage = (e.attachments?.length ?? 0) > 0
    // Si la bulle ne s'affiche pas tout de suite, il se met au travail sans attendre.
    $.clock.after(RECU_MS, async () => {
      if ((await read($, humeur)) === 'recu' && (await read($, bulle)) === null) {
        // Envoyé en plein travail, le message n'est affiché que plus tard : il le lira à ce moment-là.
        await juger($, e.text, texte !== '' && aLire.includes(texte), aImage)
        await reprendre($)
      }
    })

    const { dictee, projets } = persoActuel()

    return next(dictee ? { ...e, context: [...(e.context ?? []), noteOrale(projets.map(p => p.nom), await trActuel($))] } : e)
  })

  on('session.measure', async ($, e, next) => {
    await partagerLimites($, e.rateLimits)
    await noterMesure($, e)

    return next(e)
  })

  on('session.state', async ($, e, next) => {
    passage += 1
    const moi = passage

    if (e.status !== 'idle' && etat === 'idle') {
      commencerTache($)
    }
    etat = e.status
    await noterEtat($, e.status)
    await suivreTelephone($, e.status)

    if (e.status === 'busy') {
      await update($, geste, () => 'pense')
      await update($, detail, () => '')
    }

    if ((await read($, humeur)) !== 'recu') {
      await reprendre($)
    }

    if (e.status === 'idle') {
      $.clock.after(DODO_MS, async () => {
        if (moi === passage) {
          await devenir($, 'dodo')
        }
      })
    }

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    if (e.agentId === undefined) {
      const voulu = GESTES[e.tool] ?? 'pense'

      if ((await read($, geste)) !== voulu) {
        await update($, geste, () => voulu)
      }
      const quoi = detailDe(e.tool, { ...e }, await langueActuelle($))

      if ((await read($, detail)) !== quoi) {
        await update($, detail, () => quoi)
      }
    }
    const resultat = await next(e)

    if (e.tool.endsWith('__start_session') && resultat.deny === undefined && (await read($, reglages)).petits) {
      await relirePetits($)
    }

    if (e.agentId === undefined && resultat.deny === undefined) {
      const entree = { ...e } as Record<string, unknown>
      await noterOutil($, e.tool, entree, resultat.isError === true ? undefined : resultat.result)
      const genre = entree.run_in_background === true ? null : genreDe(e.tool, String(entree.command ?? ''), resultat.isError === true, resultat.text ?? '')

      if (resultat.isError !== true) {
        compter(pasDeLOutil(e.tool, String(entree.command ?? ''), genre === 'testsOk', lignesDe(resultat.result).plus))
      }

      if (genre !== null) {
        await reagir($, genre)
      } else if (e.tool === 'Edit' || e.tool === 'Write') {
        const fichier = String(entree.file_path ?? '').split(/[\\/]/).at(-1) ?? ''
        const fois = (modifies.get(fichier) ?? 0) + 1
        modifies.set(fichier, fois)

        if (fois === 6) {
          await reagir($, 'memeFichier', { fichier })
        }
      }
    }

    return resultat
  })

  on('command.run', { command: 'ambiance' }, async ($, e) => {
    const [voulu = '', ou = 'discussion'] = e.args.trim().toLowerCase().split(/\s+/)

    if (voulu !== '') {
      const pour = ou === 'partout' || ou === 'everywhere' ? 'tous' : ou === 'project' ? 'projet' : ou

      const text = await mettre($, voulu === 'auto' ? '' : voulu, estPortee(pour) ? pour : 'discussion')
      await progresser($)

      return { text }
    }
    await ouvrirPanneau($, 'themes', 'discussion')

    return { text: (await trActuel($))('Choisis un thème dans le panneau. Ou tape par exemple : /ambiance aurore, /ambiance aurore projet, /ambiance aurore partout, /ambiance auto.') }
  })

  on('command.run', { command: 'jouer' }, async $ => {
    const ouvre = (await read($, salle)) === null
    await ouvrirSalle($, ouvre ? 'menu' : null)

    return { text: (await trActuel($))(ouvre ? 'La salle de jeux est au-dessus de la barre de texte. Si tu ne la vois pas, agrandis la fenêtre.' : 'Salle de jeux fermée.') }
  })

  on('command.run', { command: 'telephone' }, async ($, e) => ({ text: await reglerTelephone($, e.args) }))

  on('command.run', { command: 'diagnostic' }, async $ => ({ text: await diagnostiquer($) }))

  on('command.run', { command: 'bienvenue' }, async $ => {
    await update($, accueil, () => 0)
    await ouvrirPanneau($, 'accueil')

    return { text: (await trActuel($))('On fait connaissance dans le panneau.') }
  })

  on('command.run', { command: 'sauvegarde' }, async ($, e) => ({ text: await (/^(reprendre|restore)$/i.test(e.args.trim()) ? reprendreSauvegarde($) : sauvegarder($)) }))

  on('command.run', { command: 'reglages' }, async $ => {
    await ouvrirPanneau($, 'claude')

    return { text: (await trActuel($))('Les réglages sont dans le panneau.') }
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      dit = e.answer

      if (e.isAborted) {
        await reagir($, 'interrompu')
      } else if (e.reason === 'error') {
        await reagir($, 'panne')
      }

      if (e.durationMs > LONG_MS && !e.isAborted) {
        $.ui.toast((await trActuel($))('Claude a fini, après {n} min.', { n: Math.round(e.durationMs / 60_000) }))
      }
    }
    await noterReponse($, e)

    return next(e)
  })

  // Chaque demande au modèle porte le niveau d'effort : on le lit au passage, sans rien y changer.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      await noterModele($, e.model)
      const avant = await read($, effort)
      const apres = effortDe(e.effort)

      if (apres !== avant) {
        await update($, effort, () => apres)
        const genre = changementEffort(avant, apres)

        if (genre !== null) {
          await reagir($, genre)
        }
      }
    }

    return yield* next(e)
  })

  on('session.compact', async ($, e, next) => {
    const resultat = await next(e)

    if (e.agentId === undefined && e.trigger !== 'precompute' && !('skip' in resultat)) {
      compter({ plus: { resumes: 1 } })
      await reagir($, 'resume')
    }

    return resultat
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const scene = sceneDe(e.props.scene)

    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || scene === undefined) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const tr = await trActuel($)

    return <Svg source={decorLeger(e.props.scene, scene.source, (await read($, reglages)).mouvement)} alt={tr('Décor du thème {nom}', { nom: tr(scene.nom) })} isInteractive />
  })

  on('ui.render', { component: 'ContextMenu' }, async ($, e, next) => {
    const choisi = e.props.selection?.text
    const tr = await trActuel($)

    if (voix !== undefined) {
      const { Button } = $.ui.resolve(e)

      return (
        <Button key="taire" onPress={() => voix?.couper()}>
          {tr('Arrêter la lecture')}
        </Button>
      )
    }

    if (choisi === undefined || choisi.trim() === '') {
      return next(e)
    }
    const { Box, Button } = $.ui.resolve(e)
    const cite = `${choisi.replace(/^/gm, '> ')}\n\n`
    const ecrire = (suite: string) => $.prompt.fill({ text: `${cite}${suite}`, mode: 'insert' })

    return (
      <Box flexDirection="column">
        <Button key="citer" onPress={() => ecrire('')}>
          {tr('Citer dans mon message')}
        </Button>
        <Button key="expliquer" onPress={() => ecrire(tr('Explique-moi ça simplement.'))}>
          {tr('Demander une explication simple')}
        </Button>
        <Button key="ecouter" onPress={() => dire($, choisi)}>
          {tr('Lire à voix haute')}
        </Button>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANNEAU }, ($, e) => {
    return dessinerPanneau($, e)
  })

  // Ce que les dessins demandent : voir `Demande`, dans `menu.ts`.
  on('ui.fault', async ($, e, next) => {
    await secourir($, e.module.replace(/^.*\//, ''), e.reason)

    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    const d = (e.data ?? {}) as Record<string, unknown>

    if (estBruit(d.son)) {
      await bruiter($, d.son)
    }

    if (typeof d.porter === 'string') {
      await porterSur($, d.porter)
    }

    if (estTemperament(d.temperament)) {
      await regler($, { temperament: d.temperament })
      await progresser($)
    }

    if (estGesteDuJeu(d.compte)) {
      await progresser($, { plus: { [d.compte]: 1 } })
    }

    if (d.estLa === true) {
      await progresser($, { estLa: true })
    }

    if (typeof d.menu === 'boolean' && d.menu !== (await read($, menuOuvert))) {
      const estDeplie = d.menu
      await update($, menuOuvert, () => estDeplie)
    }

    if (d.salle === null || (estJeu(d.salle) && (await ouvertsActuels($)).includes(`jeu:${d.salle}`))) {
      await ouvrirSalle($, d.salle)
    }

    if (d.ouvrir === 'themes' || d.ouvrir === 'claude' || d.ouvrir === 'tenue' || d.ouvrir === 'objectifs' || d.ouvrir === 'infos' || d.ouvrir === 'divers' || d.ouvrir === 'bilan') {
      await ouvrirPanneau($, d.ouvrir)
    }

    if (d.record !== undefined) {
      await garderRecord($, d.record)
    }

    if (d.partie !== undefined) {
      await progresser($, pasDeLaPartie(d.partie))
    }

    await demanderAuTableau($, d.tableau)

    if (d.aVuMenu === true) {
      await update($, aVuMenu, () => true)
      await $.store.set('menu-vu', true)
    }

    if (estGadget(d.objet)) {
      const g = d.objet
      const suite = [g, ...(await read($, derniersObjets)).filter(o => o !== g)].slice(0, 8)
      await update($, derniersObjets, () => suite)
      await $.store.set('derniers-objets', suite)
      await rangerNeufs($, [`objet:${g}`])
      await progresser($, { plus: { dons: 1 }, vus: { objets: [g] } })
    }

    if (typeof d.cacher === 'string') {
      await cacher($, [...(await read($, caches)).filter(id => id !== d.cacher), d.cacher])
      await reagir($, 'petitCache')
    }

    if (Array.isArray(d.arrives)) {
      const avant = await read($, arrives)
      await retenirArrives($, [...avant, ...d.arrives.filter((id): id is string => typeof id === 'string' && !avant.includes(id))])
    }

    if (d.rappeler === true) {
      await cacher($, [])
      await reagir($, 'petitsVisibles')
    }

    return next(e)
  })

  // Le bot flotte depuis la case à droite de la zone de texte : l'app n'y met pas de cadre.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const { maxColumns, floatRows, floatColumns, view } = e.props

    if (e.surface !== 'desktop' || view.agentId !== undefined) {
      return next(e)
    }

    noterPlace(floatColumns, floatRows)

    if (floatRows < 6) {
      return next(e)
    }
    const { Box, Client } = $.ui.resolve(e)
    const cle = await dessinsPrets($)

    if (cle === null) {
      return <Box width={0} height={1} />
    }
    const p = await themeActuel($)
    const mine = await read($, humeur)
    // Au chargement en plein travail, l'état n'est pas encore connu : l'app, elle, le sait.
    const { aspect, estPetit, estMuet, tous } = await famille($)
    const r = await read($, reglages)
    const langue = await langueActuelle($)
    const estParti = (await read($, bulle)) !== null
    const echelle = estPetit ? SEUL * TAILLES[r.taillePetits].fois : TAILLES[r.taille].fois
    const renvoyes = await read($, caches)
    const jouee = await read($, scene)
    const jeu = await read($, salle)
    const partie = await read($, aventure)
    const estDeplie = await read($, menuOuvert)
    // À droite de la barre de texte, la marge est libre : elles s'y mettent d'abord, puis montent. Pendant un jeu, elles se serrent.
    const infos = await disposer(
      $,
      jeu === null
        ? { mini: Math.max(largeurMax(floatColumns), Math.min(32, maxColumns)), maxi: floatColumns * 0.5, haut: floatRows * 0.7, plafond: floatRows }
        : { mini: largeurMax(0), maxi: floatColumns - SALLE.l - 1.5, haut: floatRows, plafond: floatRows },
    )
    const reserve = floatColumns >= LARGE ? infos.place.l : 0
    // La salle laisse la place des jauges, à droite.
    const large = Math.min(SALLE.max, floatColumns - (reserve > 0 ? reserve + 1.5 : 1))
    const joue = jeu !== null && large >= SALLE.l && floatRows >= SALLE.h
    const vue = e.props.isWorking && (mine === 'repos' || mine === 'fini' || mine === 'dodo') ? 'travail' : mine
    const vueArcade = { key: cle('arcade'), width: large, height: floatRows, props: { humeur: vue, fond: p.creux, encre: p.encre, accent: p.accent, aspect, records: await read($, records), ouverts: NOMS_JEUX.filter(j => ouvertsDe(partie).includes(`jeu:${j}`)), jeu, langue } }
    const vueMascotte = {
      key: cle('mascotte'),
      width: floatColumns,
      height: floatRows,
      props: {
        humeur: vue,
        geste: await read($, geste),
        effort: (await read($, effort)) ?? 'medium',
        detail: await read($, detail),
        avis: await read($, avis),
        estParti,
        projet: (await projetActuel($)).nom,
        caches: tous.filter(t => renvoyes.includes(t.id)).length,
        aspect,
        bebe: estPetit,
        estMuet,
        taille: echelle,
        mouvement: r.mouvement,
        scene: jouee,
        aVuMenu: await read($, aVuMenu),
        menuOuvert: estDeplie,
        ouverts: ouvertsDe(partie),
        jeu: progressionDe(partie, langue),
        fete: await read($, fete),
        couleur: r.couleur,
        derniers: await read($, derniersObjets),
        heure: new Date(await read($, heure)).getHours(),
        bulle: p.encre,
        encre: p.creux,
        accent: p.accent,
        parole: r.parole,
        langue,
      },
    }
    const vuePetits = { key: cle('petits'), width: floatColumns, height: floatRows, props: { petits: tous, caches: renvoyes, arrives: await read($, arrives), taille: TAILLES[r.taillePetits].fois, grand: echelle, mouvement: r.mouvement, estParti, estCouvert: estDeplie, scene: jouee, lampes: aspect.lampes, compagnon: r.compagnon, reserve, fond: p.creux, encre: p.encre, langue } }

    return (
      <Box width={0} height={1}>
        {/* Les jauges d'abord : le bot, dessiné après, passe devant. */}
        {reserve > 0 && floatRows >= infos.place.h && (
          <Box position="absolute" anchor="above" bottom={0} right={-maxColumns}>
            <Client
              key={cle('compteur')}
              module="./compteur.tsx"
              width={infos.zone.l}
              height={Math.min(floatRows, infos.zone.h)}
              props={{ ...infos.contenu, fond: p.creux, encre: p.encre, langue, estApercu: false }}
            />
          </Box>
        )}
        {joue && (
          <Box position="absolute" anchor="above" bottom={0} right={floatColumns - maxColumns - large - 0.5}>
            {langue === 'en' ? <Client {...vueArcade} module="./arcade-en.tsx" /> : <Client {...vueArcade} module="./arcade.tsx" />}
          </Box>
        )}
        {r.bot && !joue && (
          <Box position="absolute" anchor="above" bottom={0} right={-maxColumns}>
            {langue === 'en' ? <Client {...vueMascotte} module="./mascotte-en.tsx" /> : <Client {...vueMascotte} module="./mascotte.tsx" />}
          </Box>
        )}
        {/* Toujours là, même sans petits : le dernier parti a encore sa scène à finir. */}
        {r.bot && !joue && (
          <Box position="absolute" anchor="above" bottom={0} right={-maxColumns}>
            {langue === 'en' ? <Client {...vuePetits} module="./petits-en.tsx" /> : <Client {...vuePetits} module="./petits.tsx" />}
          </Box>
        )}
      </Box>
    )
  })

  // Le bot en visite, dans la bulle du message qu'il lit.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (e.surface !== 'desktop') {
      return next(e)
    }

    if (!bullesVues.has(e.requestId)) {
      bullesVues.add(e.requestId)
      const texte = e.props.text.trim()
      const rang = aLire.indexOf(enClair(texte))
      const id = e.requestId

      if (rang >= 0) {
        aLire.splice(rang, 1)
        lireBulle($, id, texte)
      } else {
        bullesNeuves.set(id, enClair(texte))
        $.clock.after(3000, () => {
          bullesNeuves.delete(id)
        })
      }
    }
    // Lu dans tous les cas : c'est ce qui fait redessiner la bulle quand il arrive.
    const visitee = await read($, bulle)
    const lu = bullesLues.get(e.requestId)
    const cle = await dessinsPrets($)

    if (cle === null || lu === undefined || visitee !== e.requestId) {
      return next(e)
    }
    const { Box, Client, Text } = $.ui.resolve(e)

    const p = await themeActuel($)
    const { aspect, estPetit, estMuet, tous } = await famille($)
    const renvoyes = await read($, caches)
    // La même bulle que celle du thème, autant que possible : elle ne change pas d'allure le temps de la visite.
    const habits = (await read($, reglages)).style ? p.style?.UserMessage : undefined
    const habit = habits !== undefined && 'length' in habits ? habits[0] : habits
    const teinte = habit?.backgroundColor?.startsWith('#') ? habit : undefined
    const papier = teinte?.backgroundColor ?? 'userMessageBackground'
    const estLong = lu.length > 60 || lu.includes('\n')

    const langue = await langueActuelle($)
    const vueMurmure = { key: cle('murmure'), width: 10.5, height: 2, props: { attenteMs: ARRIVEE_MS, depart: lu.length, bulle: p.encre, encre: p.creux, langue } }

    // L'app peint toujours son message par-dessus ce qu'un mod y ajoute. Le temps de la visite, la bulle est
    // donc la nôtre, aux mesures de l'app : 85 % de large au plus.
    return (
      <Box justifyContent="flex-end" width="100%" gap={0.5}>
        {!estMuet && (
          langue === 'en' ? <Client {...vueMurmure} module="./murmure-en.tsx" /> : <Client {...vueMurmure} module="./murmure.tsx" />
        )}
        <Box
          backgroundColor={papier}
          borderStyle="round"
          borderColor={papier}
          paddingX="lg"
          paddingY="md"
          flexShrink={0}
          {...(estLong ? { width: '85%' } : {})}
        >
          <Text maxLines={LIGNES_MAX} size="body" {...(teinte?.color !== undefined && { color: teinte.color })}>
            {lu}
          </Text>
          <Box position="absolute" top={0} left={0} width="100%" height="100%" overflow="hidden">
            {/* Une hauteur en lignes : avec « 100 % », l'app ne lui laisse que la première. Le surplus est coupé. */}
            <Client
              key={cle('lecteur')}
              module="./lecteur.tsx"
              width="100%"
              height={LIGNES_MAX + 2}
              props={{ texte: lu, attenteMs: ARRIVEE_MS, dureeMs: dureeLecture(lu), aspect: { ...aspect, ...(estPetit && { bebe: 'travail' as const }) }, petits: tous.filter(t => !renvoyes.includes(t.id)).slice(0, 5) }}
            />
          </Box>
        </Box>
      </Box>
    )
  })
}
