// Le jeu : les objectifs, ce qu'ils font gagner, et ce qui est déjà ouvert. Rien que des calculs : `progres.ts` compte et
// garde, `panneau-objectifs.tsx` montre. Les thèmes, les caractères et les couleurs unies sont ouverts à tout le monde.
import type { Aventure, Bilan, Emplacement, NomJeu, Records, Reglages } from '../types'
import { jourDe, somme } from './bilan'
import { cleJour, compact, entier } from './chiffres'
import { COSMETIQUES, EMPLACEMENTS, TENUES } from './cosmetiques'
import { FINITIONS } from './finitions'
import { GADGETS, type Gadget, NOMS_GADGETS } from './gadgets'
import { JEUX } from './jeux'
import { type Parlee, remplir, traduire } from './langues'
import { faitDe, HEBDOS, lireSemaine, lundiDe, recaler, remplisDe, SEMAINE_VIDE, semaineDe } from './semaine'
import { EFFETS, FORMES } from './voyant'

/** Ce qu'on compte, pour toujours et toutes discussions réunies. */
const COMPTEURS = ['messages', 'ecrits', 'lus', 'travailMs', 'outils', 'fichiers', 'lignes', 'recherches', 'web', 'commits', 'tests', 'petits', 'assistants', 'longueMs', 'resumes', 'tours', 'jours', 'serie', 'appMs', 'discussions', 'images', 'lectures', 'caresses', 'piques', 'lancers', 'secousses', 'plafonds', 'dons', 'parties', 'victoires', 'pluie', 'tape', 'course', 'nuit', 'matin', 'mercis', 'romans', 'hebdos'] as const
export type Compteur = (typeof COMPTEURS)[number]
/** De ceux-là on garde le meilleur, au lieu d'additionner. */
const MEILLEURS: readonly Compteur[] = ['longueMs', 'serie', 'pluie', 'tape', 'course']

const MINUTE = 60_000
const HEURE = 60 * MINUTE

/** Le repos entre deux fois qui comptent. On peut le chatouiller en rafale pour rire, pas pour gagner. */
export const REPOS: Partial<Record<Compteur, number>> = { caresses: 3 * MINUTE, piques: MINUTE, lancers: MINUTE, secousses: MINUTE, plafonds: MINUTE, dons: 2 * MINUTE, parties: MINUTE }

/** Ce qu'on a essayé, chaque chose une seule fois. */
const GENRES = ['objets', 'themes', 'caracteres', 'efforts'] as const
export type Genre = (typeof GENRES)[number]

/** Un pas de plus dans le jeu : ce qui vient d'arriver. */
export type Pas = {
  plus?: Partial<Record<Compteur, number>>
  vus?: Partial<Record<Genre, readonly string[]>>
  /** L'app est devant la personne depuis une minute. */
  estLa?: boolean
}

/** Un but, puis ce qu'il fait gagner : « objet:skate », « tenue:pirate », « tete:chat », « couleur:or », « jeu:tape »… */
export type Palier = readonly [but: number, ...gains: string[]]
export type Groupe = 'travail' | 'ensemble' | 'jeu' | 'curieux' | 'secret'
export type Defi = {
  nom: string
  signe: string
  groupe: Groupe
  /** Ce qu'il faut faire, `{n}` étant le but ; `un` quand il ne faut le faire qu'une fois. */
  texte: string
  un?: string
  /** Comment s'y prendre, quand ça ne va pas de soi. Le panneau le dit, le menu n'a pas la place. */
  aide?: string
  /** Un compteur, ce qu'on a essayé, ou le nombre d'objectifs remplis. */
  mesure: Compteur | `vus:${Genre}` | 'faits'
  /** Une durée, en millisecondes. */
  estDuree?: true
  /** Un secret ne dit pas ce qu'il faut faire : juste un indice. */
  indice?: string
  paliers: readonly Palier[]
}

export const GROUPES: Record<Groupe, string> = { travail: 'Au boulot', ensemble: 'Ensemble', jeu: 'Avec lui', curieux: 'Curiosité', secret: 'Secrets' }

export const DEFIS: Record<string, Defi> = {
  // --- Au travail.
  bavardage: { nom: 'Bavardage', signe: '💬', groupe: 'travail', texte: 'Envoie {n} messages', mesure: 'messages', paliers: [[3, 'objet:crepe'], [25, 'tete:fete'], [100, 'tenue:parisien'], [300, 'objet:micro'], [1000, 'tenue:star'], [3000, 'couleur:disco']] },
  plume: { nom: 'Belle plume', signe: '✍️', groupe: 'travail', texte: 'Fais-lui écrire {n} jetons', mesure: 'ecrits', paliers: [[10_000, 'objet:peinture'], [100_000, 'objet:tricot'], [1_000_000, 'tenue:docteur'], [10_000_000, 'tenue:jouet']] },
  lecture: { nom: 'Rat de bibliothèque', signe: '📚', groupe: 'travail', texte: 'Fais-lui lire {n} jetons', mesure: 'lus', paliers: [[1_000_000, 'forme:etoile'], [100_000_000, 'objet:moutons'], [1_000_000_000, 'couleur:galaxie']] },
  labeur: { nom: 'Heures sup’', signe: '💼', groupe: 'travail', texte: 'Fais-le travailler {n} en tout', mesure: 'travailMs', estDuree: true, paliers: [[30 * MINUTE, 'objet:marteau'], [5 * HEURE, 'objet:spa'], [24 * HEURE, 'objet:yoga'], [100 * HEURE, 'tenue:vacances']] },
  outils: { nom: 'Caisse à outils', signe: '🔧', groupe: 'travail', texte: 'Laisse-le prendre {n} fois un outil', aide: 'Lire, chercher, écrire, lancer une commande : tout compte.', mesure: 'outils', paliers: [[50, 'objet:chantier'], [500, 'tete:pompier'], [5000, 'dos:reacteur']] },
  paperasse: { nom: 'Paperasse', signe: '📄', groupe: 'travail', texte: 'Fais-lui modifier {n} fichiers', mesure: 'fichiers', paliers: [[5, 'tete:ecriteau'], [50, 'objet:cartes'], [300, 'motif:tigre']] },
  lignes: { nom: 'Au kilomètre', signe: '📏', groupe: 'travail', texte: 'Fais-lui écrire {n} lignes', aide: 'Dans tes fichiers, pas dans sa réponse.', mesure: 'lignes', paliers: [[300, 'objet:corde'], [10_000, 'motif:etoiles']] },
  enquete: { nom: 'Enquête', signe: '🔎', groupe: 'travail', texte: 'Laisse-le fouiller {n} fois', aide: 'Chaque fichier lu et chaque recherche comptent.', mesure: 'recherches', paliers: [[30, 'objet:peche'], [500, 'yeux:troisd']] },
  web: { nom: 'Tour du monde', signe: '🌍', groupe: 'travail', texte: 'Envoie-le {n} fois sur Internet', mesure: 'web', paliers: [[3, 'tete:nuage'], [40, 'main:parapluie']] },
  commits: { nom: 'Dans la boîte', signe: '📦', groupe: 'travail', texte: 'Fais-lui faire {n} commits', un: 'Fais-lui faire un commit', aide: 'Une sauvegarde de ton projet, avec git.', mesure: 'commits', paliers: [[1, 'objet:cadeau'], [25, 'dos:sabres'], [150, 'tenue:heros']] },
  tests: { nom: 'Tout est vert', signe: '✅', groupe: 'travail', texte: 'Vois {n} fois tous les tests passer', un: 'Vois tous les tests passer', mesure: 'tests', paliers: [[1, 'objet:ampoule'], [30, 'tenue:magicien']] },
  famille: { nom: 'Grande famille', signe: '👶', groupe: 'travail', texte: 'Fais venir {n} petits', un: 'Fais venir un petit', aide: 'Un petit sort pour chaque sous-discussion qui travaille.', mesure: 'petits', paliers: [[1, 'objet:yoyo'], [10, 'tete:lapin'], [40, 'tenue:fete']] },
  assistants: { nom: 'Coup de main', signe: '🐜', groupe: 'travail', texte: 'Laisse-le appeler {n} assistants', mesure: 'assistants', paliers: [[5, 'objet:cube']] },
  patience: { nom: 'Patience', signe: '⏱️', groupe: 'travail', texte: 'Attends une réponse pendant {n}', mesure: 'longueMs', estDuree: true, paliers: [[5 * MINUTE, 'objet:popcorn'], [30 * MINUTE, 'objet:douche']] },
  memoire: { nom: 'Tête pleine', signe: '🧠', groupe: 'travail', texte: 'Remplis {n} fois sa mémoire', un: 'Remplis sa mémoire jusqu’au bout', aide: 'Une très longue discussion finit par se résumer toute seule.', mesure: 'resumes', paliers: [[1, 'tete:plante']] },
  minuteur: { nom: 'Tomates', signe: '🍅', groupe: 'travail', texte: 'Finis {n} tours de minuteur', un: 'Finis un tour de minuteur', aide: 'Le minuteur se trouve dans la page Affichage.', mesure: 'tours', paliers: [[1, 'objet:bouton'], [20, 'objet:arrosoir']] },

  // --- Ensemble.
  jours: { nom: 'Fidélité', signe: '📅', groupe: 'ensemble', texte: 'Viens le voir {n} jours', mesure: 'jours', paliers: [[2, 'objet:glace'], [7, 'tenue:pirate'], [30, 'tenue:viking'], [100, 'tenue:reine']] },
  serie: { nom: 'Sans lâcher', signe: '🔥', groupe: 'ensemble', texte: 'Viens {n} jours d’affilée', aide: 'Le week-end, tu as le droit de te reposer.', mesure: 'serie', paliers: [[3, 'objet:guitare'], [7, 'tenue:noel'], [15, 'tenue:tortue']] },
  temps: { nom: 'Colocation', signe: '🏠', groupe: 'ensemble', texte: 'Passe {n} avec lui', aide: 'L’app doit être devant toi.', mesure: 'appMs', estDuree: true, paliers: [[HEURE, 'objet:skate'], [10 * HEURE, 'tenue:cowboy'], [50 * HEURE, 'objet:disco'], [200 * HEURE, 'tenue:licorne']] },
  rendezvous: { nom: 'Rendez-vous', signe: '🗓️', groupe: 'ensemble', texte: 'Remplis {n} défis de la semaine', aide: 'Il y en a trois nouveaux chaque lundi, en haut de cette page.', mesure: 'hebdos', paliers: [[3, 'couleur:bonbon'], [10, 'couleur:givre'], [25, 'couleur:braise']] },
  sujets: { nom: 'Changer de sujet', signe: '🗂️', groupe: 'ensemble', texte: 'Écris-lui dans {n} discussions', mesure: 'discussions', paliers: [[5, 'tete:chef']] },
  collection: { nom: 'Collection', signe: '🏆', groupe: 'ensemble', texte: 'Remplis {n} objectifs', mesure: 'faits', paliers: [[10, 'cou:medaille'], [30, 'couleur:argent'], [60, 'couleur:or']] },

  // --- Avec lui.
  caresses: { nom: 'Tout doux', signe: '💛', groupe: 'jeu', texte: 'Caresse-le {n} fois', aide: 'Passe et repasse la souris sur lui, sans cliquer.', mesure: 'caresses', paliers: [[3, 'yeux:etoiles'], [30, 'tenue:ange']] },
  piques: { nom: 'Guili-guili', signe: '👆', groupe: 'jeu', texte: 'Clique {n} fois sur lui', mesure: 'piques', paliers: [[10, 'yeux:nez'], [100, 'tenue:demon']] },
  lancers: { nom: 'Décollage', signe: '🚀', groupe: 'jeu', texte: 'Attrape-le et lance-le {n} fois', aide: 'Garde le clic enfoncé, tire d’un coup sec, et lâche.', mesure: 'lancers', paliers: [[3, 'objet:cerceau'], [20, 'pieds:ressorts'], [100, 'couleur:aurore']] },
  dons: { nom: 'Générosité', signe: '🎁', groupe: 'jeu', texte: 'Donne-lui {n} objets', aide: 'Clic droit sur lui, puis « Objets ».', mesure: 'dons', paliers: [[10, 'objet:tambour'], [100, 'objet:magie']] },
  parties: { nom: 'Récréation', signe: '🎮', groupe: 'jeu', texte: 'Joue {n} parties', un: 'Joue une partie', mesure: 'parties', paliers: [[1, 'jeu:pluie'], [4, 'jeu:tape'], [10, 'jeu:course'], [100, 'couleur:arcenciel']] },
  pong: { nom: 'Revanche', signe: '🏓', groupe: 'jeu', texte: 'Bats-le {n} fois à Pong', mesure: 'victoires', paliers: [[3, 'tete:chat']] },
  pluie: { nom: 'Gourmandise', signe: '🍪', groupe: 'jeu', texte: 'Marque {n} points à Pluie de cookies', mesure: 'pluie', paliers: [[30, 'dos:queue']] },
  tape: { nom: 'Chasse aux bugs', signe: '🔨', groupe: 'jeu', texte: 'Marque {n} points à Tape-bugs', mesure: 'tape', paliers: [[20, 'objet:haltere']] },
  course: { nom: 'Grandes jambes', signe: '🏃', groupe: 'jeu', texte: 'Cours {n} mètres à Grande course', mesure: 'course', paliers: [[250, 'tenue:ski']] },

  // --- Curiosité.
  objets: { nom: 'Touche-à-tout', signe: '🧺', groupe: 'curieux', texte: 'Donne-lui {n} objets différents', mesure: 'vus:objets', paliers: [[6, 'objet:piment'], [25, 'tenue:nimporte']] },
  themes: { nom: 'Décoration', signe: '🌌', groupe: 'curieux', texte: 'Essaie {n} thèmes', mesure: 'vus:themes', paliers: [[3, 'objet:neige'], [12, 'objet:parapluie'], [25, 'couleur:cameleon']] },
  caracteres: { nom: 'Sautes d’humeur', signe: '🎭', groupe: 'curieux', texte: 'Essaie ses {n} caractères', mesure: 'vus:caracteres', paliers: [[5, 'cou:grelot']] },
  efforts: { nom: 'Petite et grande vitesse', signe: '⚡', groupe: 'curieux', texte: 'Essaie {n} niveaux d’effort', aide: 'L’effort se choisit sous la barre de texte.', mesure: 'vus:efforts', paliers: [[3, 'objet:trompette']] },
  images: { nom: 'Album photo', signe: '🖼️', groupe: 'curieux', texte: 'Montre-lui {n} images', mesure: 'images', paliers: [[10, 'effet:halo']] },
  voix: { nom: 'Belle voix', signe: '🔊', groupe: 'curieux', texte: 'Écoute {n} réponses à voix haute', un: 'Écoute une réponse à voix haute', aide: 'Écris /lire, et il lit sa dernière réponse.', mesure: 'lectures', paliers: [[1, 'tete:oeuf']] },

  // --- Secrets.
  nuit: { nom: 'Oiseau de nuit', signe: '🦉', groupe: 'secret', indice: 'Les bugs dorment. Pas vous.', texte: 'Envoie {n} messages entre 22 h et 5 h', mesure: 'nuit', paliers: [[10, 'tenue:sorciere']] },
  matin: { nom: 'Chant du coq', signe: '🐓', groupe: 'secret', indice: 'Le café n’est même pas encore chaud.', texte: 'Envoie {n} messages entre 5 h et 8 h', mesure: 'matin', paliers: [[5, 'tete:fleur']] },
  merci: { nom: 'Le mot magique', signe: '💌', groupe: 'secret', indice: 'Un petit mot qu’on apprend très tôt.', texte: 'Dis-lui {n} fois merci ou s’il te plaît', mesure: 'mercis', paliers: [[5, 'forme:coeur']] },
  roman: { nom: 'Grand roman', signe: '📜', groupe: 'secret', indice: 'Il était une fois un message très, très long.', texte: 'Écris-lui {n} messages de plus de 2 000 lettres', un: 'Écris-lui un message de plus de 2 000 lettres', mesure: 'romans', paliers: [[1, 'yeux:rondes']] },
  plafond: { nom: 'Araignée', signe: '🕷️', groupe: 'secret', indice: 'Plus haut. Encore plus haut.', texte: 'Accroche-le {n} fois au plafond', mesure: 'plafonds', paliers: [[3, 'couleur:fantome']] },
  secousses: { nom: 'Milk-shake', signe: '🥤', groupe: 'secret', indice: 'À consommer bien mélangé.', texte: 'Secoue-le {n} fois', mesure: 'secousses', paliers: [[5, 'effet:gyrophare']] },
}
export const NOMS_DEFIS = Object.keys(DEFIS)

/** Chaque objectif à part : « bavardage-25 » est le palier de 25 messages. */
export type Etape = { id: string; defi: string; but: number; gains: readonly string[] }
export const etapesDe = (defi: string): Etape[] => (DEFIS[defi]?.paliers ?? []).map(([but, ...gains]) => ({ id: `${defi}-${but}`, defi, but, gains }))
export const ETAPES: readonly Etape[] = NOMS_DEFIS.flatMap(etapesDe)
const PAR_ID = new Map(ETAPES.map(o => [o.id, o]))
export const etapeDe = (id: string) => PAR_ID.get(id)

// --- Ce qui se gagne.

const EMPLACES = Object.keys(EMPLACEMENTS) as Emplacement[]
const MODELES: Record<string, string> = { tenue: 'Tenue', objet: 'Objet', jeu: 'Jeu', couleur: 'Couleur', forme: 'Ampoule', effet: 'Ampoule', ...EMPLACEMENTS }
/** Les formes et les effets de l'ampoule qui se gagnent. Les autres servent à la lire : ils sont à tout le monde. */
const AMPOULES = ['forme:etoile', 'forme:coeur', 'effet:halo', 'effet:gyrophare']

const avecCle = (genre: string, liste: readonly string[]) => liste.map(cle => `${genre}:${cle}`)
const piecesDe = (tenue: string) => EMPLACES.flatMap(e => (TENUES[tenue]?.tenue[e] === undefined ? [] : [`${e}:${TENUES[tenue]?.tenue[e]}`]))

/** Tout ce qui a une serrure. Une tenue s'ouvre avec ses pièces : elle n'est pas dans la liste. */
export const SERRURES: readonly string[] = [
  ...avecCle('objet', NOMS_GADGETS),
  ...EMPLACES.flatMap(e => avecCle(e, Object.keys(COSMETIQUES[e]))),
  ...avecCle('couleur', Object.keys(FINITIONS)),
  ...avecCle('jeu', Object.keys(JEUX)),
  ...AMPOULES,
]
const AVEC_SERRURE = new Set(SERRURES)

/** Ce qu'on a en arrivant : de quoi jouer tout de suite, et une chose à chaque endroit. */
export const DEPART: readonly string[] = [...avecCle('objet', ['biscuit', 'cafe', 'balle', 'loupe', 'livre', 'savon'] satisfies Gadget[]), 'jeu:pong', 'tete:casquette', 'yeux:soleil', 'cou:noeud', 'dos:cape', 'main:drapeau', 'pieds:baskets', 'motif:rayures']

/** Ce qu'un gain ouvre : lui-même, ou toutes les pièces d'une tenue. */
export const ouvre = (gain: string): string[] => (gain.startsWith('tenue:') ? piecesDe(gain.slice(6)) : [gain])

/** Tout ce qui est ouvert pour cette personne. */
export function ouvertsDe(a: Aventure): string[] {
  const gagnes = new Set([...DEPART, ...a.gagnes])

  return a.estLibre ? [...SERRURES] : SERRURES.filter(s => gagnes.has(s))
}

/** Cette chose est-elle à portée ? Ce qui n'a pas de serrure l'est toujours ; une tenue, quand toutes ses pièces le sont. */
export const estAMoi = (ouverts: ReadonlySet<string>, cle: string) => ouvre(cle).every(c => !AVEC_SERRURE.has(c) || ouverts.has(c))

/** Son nom et son genre : « Pirate », « Tenue ». */
export function decrire(cle: string): { genre: string; nom: string; signe: string } {
  const [genre = '', quoi = ''] = cle.split(':')
  const objet = genre === 'objet' ? GADGETS[quoi as Gadget] : genre === 'jeu' ? JEUX[quoi as NomJeu] : undefined
  const nom = objet?.nom ?? (genre === 'tenue' ? TENUES : genre === 'couleur' ? FINITIONS : genre === 'forme' ? FORMES : genre === 'effet' ? EFFETS : COSMETIQUES[genre as Emplacement])?.[quoi]?.nom ?? quoi
  const signe = objet?.signe ?? ({ tenue: '👔', couleur: '🎨', forme: '💡', effet: '💡' } as Record<string, string>)[genre] ?? '🎩'

  return { genre: MODELES[genre] ?? '', nom, signe }
}

/** L'objectif qui fait gagner cette chose. */
export const quiDonne = (cle: string): Etape | undefined => ETAPES.find(o => o.gains.some(g => g === cle || ouvre(g).includes(cle)))

// --- Où on en est.

export const AVENTURE_VIDE: Aventure = { comptes: {}, vus: {}, faits: [], gagnes: [], neufs: [], jour: '', vuA: 0, repos: {}, semaine: SEMAINE_VIDE, estLibre: false }

const nombre = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)
const objet = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const textes = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [])

/** Ce qui est gardé, débarrassé de ce qu'on ne connaît pas ; `null` quand le jeu n'a pas encore commencé. */
export function lireAventure(v: unknown): Aventure | null {
  if (typeof v !== 'object' || v === null) {
    return null
  }
  const lu = objet(v)
  const comptes = objet(lu.comptes)
  const vus = objet(lu.vus)

  return {
    comptes: Object.fromEntries(COMPTEURS.filter(c => nombre(comptes[c]) > 0).map(c => [c, nombre(comptes[c])])),
    vus: Object.fromEntries(GENRES.map(g => [g, textes(vus[g])] as const).filter(([, l]) => l.length > 0)),
    faits: textes(lu.faits).filter(id => PAR_ID.has(id)),
    gagnes: textes(lu.gagnes).filter(c => AVEC_SERRURE.has(c)),
    neufs: textes(lu.neufs),
    jour: typeof lu.jour === 'string' ? lu.jour : '',
    vuA: nombre(lu.vuA),
    repos: Object.fromEntries(COMPTEURS.filter(c => REPOS[c] !== undefined && nombre(objet(lu.repos)[c]) > 0).map(c => [c, nombre(objet(lu.repos)[c])])),
    semaine: lireSemaine(lu.semaine),
    estLibre: lu.estLibre === true,
  }
}

/** Le chiffre qui fait avancer ce défi. */
export function mesurerDefi(a: Aventure, defi: string): number {
  const { mesure } = DEFIS[defi] ?? {}

  return mesure === undefined ? 0 : mesure === 'faits' ? a.faits.length : mesure.startsWith('vus:') ? (a.vus[mesure.slice(4)]?.length ?? 0) : (a.comptes[mesure] ?? 0)
}

/** Remplit ce qui peut l'être, jusqu'à ce que plus rien ne bouge : un objectif rempli peut en remplir un autre. */
function recompenser(a: Aventure): Aventure {
  const finis = ETAPES.filter(o => !a.faits.includes(o.id) && mesurerDefi(a, o.defi) >= o.but)

  if (finis.length === 0) {
    return a
  }
  const gains = finis.flatMap(o => o.gains)

  return recompenser({
    ...a,
    faits: [...a.faits, ...finis.map(o => o.id)],
    gagnes: [...new Set([...a.gagnes, ...gains.flatMap(ouvre)])],
    neufs: [...new Set([...gains, ...a.neufs])],
  })
}

const PRESENCE_MS = MINUTE

/** Ce qu'il reste à attendre avant que ce geste compte de nouveau ; 0 quand il compte. Une horloge reculée ne bloque rien. */
export function resteRepos(a: Aventure, c: Compteur, maintenant: number): number {
  const passe = maintenant - (a.repos[c] ?? 0)

  return passe < 0 ? 0 : Math.max(0, (REPOS[c] ?? 0) - passe)
}

/** Ce qui vient d'arriver, ajouté au reste. Ne change rien s'il n'y a rien. */
export function avancer(a: Aventure, { plus = {}, vus = {}, estLa = false }: Pas, maintenant: number): Aventure {
  const jour = cleJour(maintenant)
  const comptes = { ...a.comptes }
  const ajouter = (c: Compteur, n: number) => {
    if (n > 0) comptes[c] = MEILLEURS.includes(c) ? Math.max(comptes[c] ?? 0, n) : (comptes[c] ?? 0) + n
  }
  const repos = { ...a.repos }
  for (const c of COMPTEURS) {
    const n = nombre(plus[c])

    if (n > 0 && resteRepos(a, c, maintenant) === 0) {
      ajouter(c, n)
      if (REPOS[c] !== undefined) repos[c] = maintenant
    }
  }
  const estNouveauJour = nombre(plus.messages) > 0 && a.jour !== jour
  ajouter('jours', estNouveauJour ? 1 : 0)
  // Plusieurs discussions peuvent être à l'écran : une même minute ne compte qu'une fois.
  const compteLaMinute = estLa && maintenant - a.vuA >= PRESENCE_MS * 0.9
  ajouter('appMs', compteLaMinute ? PRESENCE_MS : 0)
  const essayes: Record<string, string[]> = Object.fromEntries(GENRES.map(g => [g, [...new Set([...(a.vus[g] ?? []), ...(vus[g] ?? [])])]] as [string, string[]]).filter(([, l]) => l.length > 0))
  // Ce qui arrive avec le lundi compte déjà pour la nouvelle semaine.
  const commencee = semaineDe(a.semaine, a.comptes, maintenant)
  const remplis = remplisDe(commencee, comptes)
  ajouter('hebdos', remplis.length)
  const semaine = remplis.length === 0 ? commencee : { ...commencee, faits: [...commencee.faits, ...remplis] }
  const aChange = semaine !== a.semaine || COMPTEURS.some(c => comptes[c] !== a.comptes[c]) || GENRES.some(g => (essayes[g]?.length ?? 0) !== (a.vus[g]?.length ?? 0))

  return aChange ? recompenser({ ...a, comptes, vus: essayes, repos, semaine, jour: estNouveauJour ? jour : a.jour, vuA: compteLaMinute ? maintenant : a.vuA }) : a
}

/** Deux pas en un. */
export function reunir(a: Pas, b: Pas): Pas {
  const plus = { ...a.plus }
  for (const [c, n] of Object.entries(b.plus ?? {}) as [Compteur, number][]) plus[c] = MEILLEURS.includes(c) ? Math.max(plus[c] ?? 0, n) : (plus[c] ?? 0) + n

  return {
    plus,
    vus: Object.fromEntries(GENRES.map(g => [g, [...new Set([...(a.vus?.[g] ?? []), ...(b.vus?.[g] ?? [])])]] as const).filter(([, l]) => l.length > 0)),
    ...((a.estLa === true || b.estLa === true) && { estLa: true }),
  }
}

/** Deux parties en une, après un changement d'ordinateur : rien ne s'additionne, rien ne se perd. `la` est la sauvegarde. */
export function reunirAventures(ici: Aventure, la: Aventure): Aventure {
  const comptes = Object.fromEntries(COMPTEURS.map(c => [c, Math.max(ici.comptes[c] ?? 0, la.comptes[c] ?? 0)] as const).filter(([, n]) => n > 0))
  const chemin = (a: Aventure) => a.semaine.defis.reduce((n, cle) => n + faitDe(a.semaine, a.comptes, cle) / (HEBDOS[cle]?.but ?? 1), 0)
  const laSienne = la.semaine.lundi > ici.semaine.lundi || (la.semaine.lundi === ici.semaine.lundi && chemin(la) > chemin(ici)) ? la : ici
  const ensemble = (x: readonly string[], y: readonly string[]) => [...new Set([...x, ...y])]

  return recompenser({
    comptes,
    vus: Object.fromEntries(GENRES.map(g => [g, ensemble(ici.vus[g] ?? [], la.vus[g] ?? [])] as const).filter(([, l]) => l.length > 0)),
    faits: ensemble(ici.faits, la.faits),
    gagnes: ensemble(ici.gagnes, la.gagnes),
    neufs: ensemble(ici.neufs, la.neufs).filter(g => ici.neufs.includes(g) || !ici.gagnes.includes(g)),
    jour: la.jour > ici.jour ? la.jour : ici.jour,
    vuA: Math.max(ici.vuA, la.vuA),
    repos: { ...la.repos, ...ici.repos },
    semaine: recaler(laSienne.semaine, laSienne.comptes, comptes),
    estLibre: la.estLibre,
  })
}

/** Ce qu'il porte et ce qui est dans sa penderie : on ne lui retire rien. */
export function affaires(r: Reglages): string[] {
  const habits = [r.tenue, ...(r.gardees ?? []).map(g => g.tenue)].flatMap(t => EMPLACES.flatMap(e => (t[e] === undefined ? [] : [`${e}:${t[e]}`])))

  return [...new Set([...habits, ...[r.couleur, ...(r.gardees ?? []).map(g => g.couleur)].map(c => `couleur:${c}`), `forme:${r.lampes.forme}`, `effet:${r.lampes.effet}`])].filter(c => AVEC_SERRURE.has(c))
}

/** Ce qu'on savait déjà de la personne, avant le jeu. */
export type Passe = { bilan: Bilan; records: Records; reglages: Reglages; objets: readonly string[] }

/** Le début du jeu. Ce qui a été fait avant compte, et ce qu'il porte reste à lui. */
export function naitre({ bilan, records, reglages, objets }: Passe, maintenant: number): Aventure {
  const jours = Object.entries(bilan.jours)
  const s = somme(jours.map(([, j]) => j))
  const entre = (de: number, a: number) => s.heures.slice(de, a).reduce((n, v) => n + v, 0)
  const scores = (['pluie', 'tape', 'course'] as const).map(j => [j, records[j] ?? 0] as const)
  const actifs = jours.filter(([, j]) => j.messages > 0).map(([cle]) => cle)
  const neuf = avancer(
    // Pas encore de défis : ce qui a été fait avant les remplirait tous d'un coup.
    { ...AVENTURE_VIDE, gagnes: affaires(reglages), semaine: { ...SEMAINE_VIDE, lundi: lundiDe(maintenant) } },
    {
      plus: {
        messages: s.messages, ecrits: s.ecrits, lus: s.lus, travailMs: s.travailMs, outils: s.outils, fichiers: s.fichiers, assistants: s.assistants, longueMs: s.longueMs, tours: s.tours,
        discussions: s.discussions, serie: bilan.serie.record, nuit: entre(22, 24) + entre(0, 5), matin: entre(5, 8), victoires: records.pong ?? 0, ...Object.fromEntries(scores),
        // On ne sait que ça des parties d'avant.
        parties: (records.pong ?? 0) + scores.filter(([, n]) => n > 0).length,
        dons: objets.length,
      },
      vus: { objets, caracteres: [reglages.temperament] },
    },
    maintenant,
  )

  // Le jour de la naissance est déjà compté s'il a eu des messages.
  const comptes = { ...neuf.comptes, ...(actifs.length > 0 && { jours: actifs.length }) }

  return recompenser({ ...neuf, comptes, semaine: semaineDe(SEMAINE_VIDE, comptes, maintenant), jour: actifs.includes(cleJour(maintenant)) ? cleJour(maintenant) : '', neufs: [] })
}

/** Le prochain palier de ce défi, et le chemin déjà fait ; `null` quand tout y est fait. */
export function prochain(a: Aventure, defi: string): { etape: Etape; fait: number; part: number } | null {
  const etape = etapesDe(defi).find(o => !a.faits.includes(o.id))
  const fait = mesurerDefi(a, defi)

  return etape === undefined ? null : { etape, fait: Math.min(fait, etape.but), part: Math.min(1, fait / etape.but) }
}

/** Ce qui est le plus près d'être rempli ; les secrets n'y sont pas. */
export const bientot = (a: Aventure, combien: number) =>
  NOMS_DEFIS.filter(d => DEFIS[d]?.groupe !== 'secret')
    .flatMap(d => prochain(a, d) ?? [])
    .sort((x, y) => y.part - x.part)
    .slice(0, combien)

/** Un but, écrit comme il se dit : « 1 000 », « 5 h ». */
function ecrireNombre(n: number, estDuree: boolean, langue: Parlee): string {
  if (!estDuree) {
    return n >= 1_000_000 ? compact(n, langue) : entier(n, langue)
  }

  return n >= HEURE ? remplir(traduire(langue, '{h} h'), { h: entier(Math.floor(n / HEURE), langue) }) : remplir(traduire(langue, '{m} min'), { m: Math.floor(n / MINUTE) })
}

const ecrireBut = (defi: string, n: number, langue: Parlee) => ecrireNombre(n, DEFIS[defi]?.estDuree === true, langue)

/** Ce qu'il faut faire, en une phrase. */
export const ecrireEtape = (e: Etape, langue: Parlee) => remplir(traduire(langue, (e.but === 1 ? DEFIS[e.defi]?.un : undefined) ?? DEFIS[e.defi]?.texte ?? ''), { n: ecrireBut(e.defi, e.but, langue) })

/** Le chemin fait : « 34 / 100 ». */
export function ecrireCompte(e: Etape, fait: number, langue: Parlee): string {
  const ecrire = (n: number) => (DEFIS[e.defi]?.estDuree === true ? (n < MINUTE ? '0' : ecrireBut(e.defi, n, langue)) : e.but >= 10_000 ? compact(Math.floor(n), langue) : entier(Math.floor(n), langue))

  return `${ecrire(fait)} / ${ecrire(e.but)}`
}

/** Un défi de la semaine, prêt à montrer. */
export type LigneHebdo = { defi: string; signe: string; nom: string; texte: string; aide: string; compte: string; part: number; estFait: boolean }

export const semaineEcrite = (a: Aventure, langue: Parlee): LigneHebdo[] =>
  a.semaine.defis.flatMap(cle => {
    const d = HEBDOS[cle]

    if (d === undefined) {
      return []
    }
    const fait = faitDe(a.semaine, a.comptes, cle)
    const ecrire = (n: number) => (d.estDuree === true && n < MINUTE ? '0' : ecrireNombre(Math.floor(n), d.estDuree === true, langue))

    return [{ defi: cle, signe: d.signe, nom: traduire(langue, d.nom), texte: remplir(traduire(langue, d.texte), { n: ecrire(d.but) }), aide: d.aide === undefined ? '' : traduire(langue, d.aide), compte: `${ecrire(fait)} / ${ecrire(d.but)}`, part: fait / d.but, estFait: a.semaine.faits.includes(cle) }]
  })

/** Ce que le menu du clic droit montre du jeu, déjà traduit. */
export type Progression = {
  rang: string
  faits: number
  tous: number
  /** Le chemin jusqu'au rang d'après, de 0 à 1. */
  part: number
  /** Les défis de la semaine qui restent à faire. */
  semaine: LigneHebdo[]
  proches: { defi: string; signe: string; nom: string; texte: string; compte: string; part: number }[]
  neufs: readonly string[]
}

export function progressionDe(a: Aventure, langue: Parlee, combien = 8): Progression {
  const faits = a.faits.length
  const r = rangDe(faits)

  return {
    rang: traduire(langue, r.nom),
    faits,
    tous: ETAPES.length,
    part: r.a > r.de ? (faits - r.de) / (r.a - r.de) : 1,
    semaine: semaineEcrite(a, langue).filter(d => !d.estFait),
    proches: bientot(a, combien).map(({ etape, fait, part }) => ({ defi: etape.defi, signe: DEFIS[etape.defi]?.signe ?? '', nom: traduire(langue, DEFIS[etape.defi]?.nom ?? ''), texte: ecrireEtape(etape, langue), compte: ecrireCompte(etape, fait, langue), part })),
    neufs: a.neufs,
  }
}

/** Ce que vous êtes l'un pour l'autre, selon le nombre d'objectifs remplis. */
const RANGS: readonly (readonly [number, string])[] = [[0, 'Premiers pas'], [5, 'Bonne entente'], [12, 'Belle équipe'], [22, 'Vraie complicité'], [34, 'Duo de choc'], [48, 'Équipe de rêve'], [62, 'Duo légendaire'], [ETAPES.length, 'Plus rien à vous apprendre']]

export function rangDe(faits: number): { nom: string; suivant: string | null; de: number; a: number } {
  const i = RANGS.findLastIndex(([n]) => faits >= n)
  const [de, nom] = RANGS[i] ?? [0, '']
  const [a, suivant] = RANGS[i + 1] ?? [de, null]

  return { nom, suivant, de, a }
}

/** Combien de choses ouvertes, par sorte. */
export function inventaire(ouverts: ReadonlySet<string>): { nom: string; ouverts: number; tous: number }[] {
  const compter = (nom: string, cles: readonly string[]) => ({ nom, ouverts: cles.filter(c => estAMoi(ouverts, c)).length, tous: cles.length })
  const de = (genres: readonly string[]) => SERRURES.filter(s => genres.includes(s.split(':')[0] ?? ''))

  return [compter('Objets', de(['objet'])), compter('Tenues', avecCle('tenue', Object.keys(TENUES))), compter('Cosmétiques', de([...EMPLACES, 'forme', 'effet'])), compter('Couleurs vivantes', de(['couleur'])), compter('Jeux', de(['jeu']))]
}

/** Ce que le bilan du jour vient de gagner : tout ce qu'il compte fait avancer le jeu. */
export function pasDuBilan(avant: Bilan, apres: Bilan, maintenant: number): Pas {
  const [de, a] = [jourDe(avant, maintenant), jourDe(apres, maintenant)]
  const plus = Object.fromEntries((['messages', 'ecrits', 'lus', 'travailMs', 'outils', 'fichiers', 'assistants', 'tours', 'discussions'] as const).map(c => [c, Math.max(0, a[c] - de[c])]))

  return { plus: { ...plus, longueMs: a.longueMs, serie: apres.serie.record } }
}

const FOUILLES = /^(Read|Grep|Glob)$/
const TOILE = /^Web(Search|Fetch)$/

/** Ce qu'un outil qui a bien marché fait avancer. `lignes`, celles qu'il a écrites. */
export const pasDeLOutil = (outil: string, commande: string, estTestReussi: boolean, lignes: number): Pas => ({
  plus: {
    lignes,
    ...(FOUILLES.test(outil) && { recherches: 1 }),
    ...(TOILE.test(outil) && { web: 1 }),
    ...(/\bgit\b[^|;&\n]*\bcommit\b/.test(commande) && { commits: 1 }),
    ...(estTestReussi && { tests: 1 }),
  },
})

/** Ce qu'un message raconte, sans rien en garder : seulement des comptes. */
export function pasDuMessage(texte: string, images: number, maintenant: number): Pas {
  const h = new Date(maintenant).getHours()

  return {
    plus: {
      images,
      ...((h >= 22 || h < 5) && { nuit: 1 }),
      ...(h >= 5 && h < 8 && { matin: 1 }),
      ...(/\b(merci|thanks?|thx|please|stp|s['’]il (te|vous) pla[iî]t)\b/i.test(texte) && { mercis: 1 }),
      ...(texte.length >= 2000 && { romans: 1 }),
    },
  }
}

/** Ce qu'on lui fait à la souris. */
const GESTES_DU_JEU = ['caresses', 'piques', 'lancers', 'secousses', 'plafonds'] as const
export type GesteDuJeu = (typeof GESTES_DU_JEU)[number]
export const estGesteDuJeu = (v: unknown): v is GesteDuJeu => (GESTES_DU_JEU as readonly unknown[]).includes(v)

/** Une partie finie, comme la salle de jeux l'annonce. */
export function pasDeLaPartie(v: unknown): Pas {
  const { jeu, score, estGagnee } = objet(v)

  return typeof jeu === 'string' && Object.hasOwn(JEUX, jeu) ? { plus: { parties: 1, ...(jeu === 'pong' ? { victoires: estGagnee === true ? 1 : 0 } : { [jeu]: nombre(score) }) } } : {}
}
