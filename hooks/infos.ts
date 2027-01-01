import type { Forme } from '../types'

/** Les familles d'infos, dans l'ordre des réglages. */
export const GROUPES_INFOS = { claude: 'Claude', discussion: 'Cette discussion', toi: 'Ta journée' } as const
export type GroupeInfos = keyof typeof GROUPES_INFOS

export type Info = {
  nom: string
  aide: string
  signe: string
  groupe: GroupeInfos
  /** Les formes possibles ; la première est celle de base. */
  formes: readonly [Forme, ...Forme[]]
}

const PART = ['barre', 'anneau', 'chiffre'] as const
const ROND = ['anneau', 'barre', 'chiffre'] as const

/** Ce qu'on peut afficher contre le bord droit, à activer dans les réglages. Ce que chacune montre est dans `mesures.ts`. */
export const INFOS: Record<string, Info> = {
  session: { nom: 'Session', aide: 'La limite des cinq heures.', signe: '⏳', groupe: 'claude', formes: PART },
  semaine: { nom: 'Semaine', aide: 'La limite de la semaine.', signe: '📅', groupe: 'claude', formes: PART },
  contexte: { nom: 'Mémoire', aide: 'La place que prend la discussion dans sa tête.', signe: '🧠', groupe: 'claude', formes: PART },
  cache: { nom: 'Au chaud', aide: 'Tant que la discussion est au chaud, il la relit plus vite et pour moins cher.', signe: '☕', groupe: 'claude', formes: ROND },
  jetons: { nom: 'Jetons', aide: 'Ce qu’il a écrit dans ses dernières réponses, réflexion comprise.', signe: '✍️', groupe: 'claude', formes: ['courbe', 'chiffre'] },
  cout: { nom: 'Coût', aide: 'Une estimation au prix de l’API. Avec un abonnement, ce n’est pas une facture.', signe: '💰', groupe: 'claude', formes: ['chiffre'] },
  modele: { nom: 'Modèle et effort', aide: 'Qui répond, et avec combien d’effort.', signe: '🤖', groupe: 'claude', formes: ['marches'] },
  reponse: { nom: 'Réponse', aide: 'La durée de la réponse en cours, ou de la dernière.', signe: '⏱️', groupe: 'discussion', formes: ['chiffre', 'courbe'] },
  messages: { nom: 'Messages', aide: 'Combien tu en as envoyé ici.', signe: '💬', groupe: 'discussion', formes: ['chiffre', 'courbe'] },
  outils: { nom: 'Outils', aide: 'Combien de fois il a pris un outil.', signe: '🔧', groupe: 'discussion', formes: ['chiffre'] },
  fichiers: { nom: 'Fichiers', aide: 'Ceux qu’il a modifiés ici.', signe: '📄', groupe: 'discussion', formes: ['chiffre'] },
  taches: { nom: 'Liste de tâches', aide: 'Où il en est dans sa liste.', signe: '✅', groupe: 'discussion', formes: ROND },
  petits: { nom: 'Sous-discussions', aide: 'Celles qui travaillent ou qui t’attendent.', signe: '👶', groupe: 'discussion', formes: ['chiffre'] },
  assistants: { nom: 'Assistants', aide: 'Ceux qu’il a lancés, et qui travaillent encore.', signe: '🐜', groupe: 'discussion', formes: ['chiffre'] },
  git: { nom: 'Dépôt git', aide: 'Les fichiers changés depuis le dernier commit.', signe: '🌿', groupe: 'discussion', formes: ['chiffre'] },
  travail: { nom: 'Travail du jour', aide: 'Le temps où il a travaillé aujourd’hui, toutes discussions additionnées.', signe: '💼', groupe: 'toi', formes: ['chiffre', 'courbe'] },
  minuteur: { nom: 'Minuteur', aide: 'Un temps de travail, puis une pause. Il te prévient à la fin.', signe: '🍅', groupe: 'toi', formes: ROND },
  objectifs: { nom: 'Ma liste du jour', aide: 'Tu les écris plus bas, tu les coches d’un clic.', signe: '🎯', groupe: 'toi', formes: ['points', 'anneau', 'chiffre'] },
  serie: { nom: 'Série de jours', aide: 'Les jours d’affilée avec lui. Un week-end de repos ne casse rien.', signe: '🔥', groupe: 'toi', formes: ['chiffre', 'points'] },
  heure: { nom: 'Heure', aide: 'Pour ne pas rater le dîner.', signe: '🕐', groupe: 'toi', formes: ['chiffre'] },
  records: { nom: 'Records des jeux', aide: 'Tes meilleurs scores.', signe: '🏆', groupe: 'toi', formes: ['chiffre'] },
}
export const INFOS_DE_BASE: readonly string[] = ['session', 'semaine']
export const estInfo = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(INFOS, v)

/** La forme choisie si cette info sait la prendre, sinon celle de base. */
export const formeDe = (cle: string, formes: Readonly<Record<string, Forme>>): Forme => {
  const possibles = INFOS[cle]?.formes ?? ['chiffre']
  const voulue = formes[cle]

  return voulue !== undefined && possibles.includes(voulue) ? voulue : (possibles[0] ?? 'chiffre')
}

export const NOMS_FORMES: Record<Forme, string> = { barre: 'Barre', anneau: 'Anneau', courbe: 'Courbe', chiffre: 'Chiffre', points: 'Points', marches: 'Marches' }

/** Des tableaux tout faits, pour commencer. */
export const TABLEAUX: Record<string, { nom: string; infos: readonly string[] }> = {
  simple: { nom: 'L’essentiel', infos: INFOS_DE_BASE },
  calme: { nom: 'Concentration', infos: ['session', 'semaine', 'minuteur', 'objectifs', 'heure'] },
  chantier: { nom: 'Gros chantier', infos: ['session', 'semaine', 'contexte', 'taches', 'fichiers', 'git', 'reponse', 'assistants'] },
  curieux: { nom: 'Curieux', infos: ['session', 'semaine', 'contexte', 'jetons', 'outils', 'cout', 'modele', 'cache'] },
  journee: { nom: 'Ma journée', infos: ['session', 'semaine', 'travail', 'messages', 'serie', 'records', 'heure'] },
}
