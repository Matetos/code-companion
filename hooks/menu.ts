import type { Emplacement, NomJeu, Onglet, Temperament, Tenue } from '../types'
import { estAMoi, type GesteDuJeu, type Progression } from './aventure'
import { COSMETIQUES, EMPLACEMENTS, estMemeTenue, TENUES } from './cosmetiques'
import { COULEURS, DU_THEME } from './couleurs'
import { FINITIONS } from './finitions'
import { GADGETS, type Gadget, NOMS_FAMILLES, NOMS_GADGETS } from './gadgets'
import { type Famille, FAMILLES } from './gadgets-outils'
import { JEUX } from './jeux'
import { type Place, type Region, TAILLE } from './marche'
import { TEMPERAMENTS } from './temperaments'

/** Ce que les dessins demandent au mod. */
export type Demande = {
  son?: string
  /** L'habiller : « tete:casquette », « tenue:pirate », « couleur:or »… Voir `porterSur`, dans `progres.ts`. */
  porter?: string
  temperament?: Temperament
  /** Ouvrir ce jeu ; `null` ferme la salle. */
  salle?: NomJeu | null
  ouvrir?: Onglet
  /** Cacher un petit, ou les rappeler tous. */
  cacher?: string
  rappeler?: boolean
  /** Ceux qui viennent de sortir pour la première fois. */
  arrives?: string[]
  aVuMenu?: boolean
  /** Il vient de recevoir cet objet : il passe devant dans le menu. */
  objet?: Gadget
  record?: { jeu: NomJeu; score: number }
  /** Une partie vient de finir. */
  partie?: { jeu: NomJeu; score: number; estGagnee: boolean }
  /** Ce que la souris vient de lui faire, pour le jeu d'objectifs. */
  compte?: GesteDuJeu
  /** L'app est devant la personne depuis une minute de plus. */
  estLa?: boolean
  /** Le menu vient de se déplier, ou de se replier : les petits lui laissent la place. */
  menu?: boolean
}

/** Ce qui attend d'être dit au mod, et l'heure du dernier envoi. */
export type Courrier = { envois: Demande[]; poste: number }
const ENTRE_ENVOIS_MS = 80

/**
 * Envoie au mod ce qui attend. L'app ne garde qu'un message par image, le dernier : tout ce qui peut partir ensemble
 * part donc d'un coup, et le reste un peu plus tard.
 */
export function poster(c: Courrier, t: number, envoyer: (d: Demande) => void) {
  if (c.envois.length === 0 || t - c.poste < ENTRE_ENVOIS_MS) {
    return
  }
  const lettre: Demande = {}

  while (c.envois[0] !== undefined && Object.keys(c.envois[0]).every(k => !Object.hasOwn(lettre, k))) {
    Object.assign(lettre, c.envois.shift())
  }
  c.poste = t
  envoyer(lettre)
}

export const PAGES = {
  objets: { nom: 'Objets', signe: '🎁' },
  tenue: { nom: 'Tenue', signe: '🎩' },
  caractere: { nom: 'Caractère', signe: '🎭' },
  jeux: { nom: 'Jeux', signe: '🎮' },
  objectifs: { nom: 'Objectifs', signe: '🏆' },
  plus: { nom: 'Plus', signe: '⚙️' },
} as const
export type Page = keyof typeof PAGES
export const NOMS_PAGES = Object.keys(PAGES) as Page[]

/** Une case : ce qu'on y lit, et ce qu'elle fait. `objet` se joue sur place, le reste se demande au mod. */
export type Case = {
  cle: string
  nom: string
  signe: string
  /** Une ligne de plus, en petit. */
  detail?: string
  /** Un échantillon de couleur, à la place du signe. */
  teinte?: string
  /** Le chemin déjà fait, de 0 à 1 : une barre au pied de la case, et le compte en face du nom. */
  part?: number
  compte?: string
  /** Déjà traduit : les objectifs arrivent tout écrits. */
  estEcrit?: true
  estAllumee?: boolean
  /** Gagné il y a peu, pas encore essayé. */
  estNeuf?: boolean
  objet?: Gadget
  /** Un objet tiré au sort. */
  estHasard?: boolean
  /** Ouvre ce rayon de la page, ou revient au début avec `null`. */
  rayon?: string | null
  demande?: Demande
  /** Le menu reste ouvert, pour en essayer plusieurs. */
  reste?: boolean
}

const SIGNES: Record<Emplacement, string> = { tete: '🎩', yeux: '👓', cou: '🎀', dos: '🦸', main: '🪄', pieds: '👟', motif: '🎨' }
const ENDROITS = Object.keys(EMPLACEMENTS) as Emplacement[]

/** Devant tant qu'il n'a pas assez servi. */
const CLASSIQUES: readonly Gadget[] = ['biscuit', 'cafe', 'balle', 'guitare', 'savon', 'neige', 'skate', 'cadeau']

export type Contenu = {
  tenue: Tenue
  /** La clé de sa couleur, dans les réglages. */
  couleur: string
  temperament: Temperament
  /** Combien de petits sont cachés. */
  caches: number
  /** Ce qui est débloqué. Le reste ne se montre pas ici : il est dans le panneau, avec la façon de le gagner. */
  ouverts: ReadonlySet<string>
  jeu: Progression
  /** Le rayon ouvert, et les objets donnés en dernier, le plus récent d'abord. */
  rayon?: string | null
  derniers?: readonly Gadget[]
  /** Combien de cases le menu montre d'un coup. */
  places?: number
}

const RETOUR: Case = { cle: 'retour', nom: 'Retour', signe: '◂', rayon: null, reste: true }
const PLACES = 18

/** Le hasard, puis tout ce qu'il a ; quand ça déborde, les derniers donnés et les rayons. Un objet est à deux clics au plus. */
function casesObjets({ rayon = null, derniers = [], places = PLACES, ouverts, jeu }: Contenu): Case[] {
  const aLui = NOMS_GADGETS.filter(g => ouverts.has(`objet:${g}`))
  const caseObjet = (g: Gadget): Case => ({ cle: g, nom: GADGETS[g].nom, signe: GADGETS[g].signe, objet: g, estNeuf: jeu.neufs.includes(`objet:${g}`) })
  const hasard: Case = { cle: 'hasard', nom: 'Hasard', signe: '🎲', estHasard: true }

  if (rayon !== null) {
    return [RETOUR, ...aLui.filter(g => GADGETS[g].famille === rayon).map(caseObjet)]
  }

  if (aLui.length < places) {
    return [hasard, ...aLui.map(caseObjet)]
  }
  const rayons = NOMS_FAMILLES.filter(f => aLui.some(g => GADGETS[g].famille === f))
  const neufs = aLui.filter(g => jeu.neufs.includes(`objet:${g}`))
  // Dans une fenêtre minuscule, il y aura des flèches : les derniers donnés restent devant quand même.
  const devant = [...new Set([...neufs, ...derniers, ...CLASSIQUES, ...aLui])].filter(g => aLui.includes(g)).slice(0, Math.max(4, places - 1 - rayons.length))

  return [hasard, ...devant.map(caseObjet), ...rayons.map((f: Famille): Case => ({ cle: `rayon-${f}`, nom: FAMILLES[f].nom, signe: FAMILLES[f].signe, rayon: f, reste: true }))]
}

/** Un rayon par endroit ; dedans, tout ce qu'il a, à essayer l'un après l'autre. */
function casesTenue({ rayon = null, tenue, couleur, ouverts, jeu }: Contenu): Case[] {
  const habit = (porter: string, nom: string, plus: Partial<Case> = {}): Case => ({ cle: porter, nom, signe: '', demande: { porter }, reste: true, estNeuf: jeu.neufs.includes(porter), ...plus })
  const aLui = (genre: string, cles: readonly string[]) => cles.filter(cle => estAMoi(ouverts, `${genre}:${cle}`))

  if (rayon === 'tenues') {
    return [RETOUR, ...aLui('tenue', Object.keys(TENUES)).map(cle => habit(`tenue:${cle}`, TENUES[cle]?.nom ?? cle, { estAllumee: estMemeTenue(TENUES[cle]?.tenue ?? {}, tenue) }))]
  }

  if (rayon === 'couleur') {
    return [
      RETOUR,
      ...aLui('couleur', Object.keys(FINITIONS)).map(cle => habit(`couleur:${cle}`, FINITIONS[cle]?.nom ?? cle, { teinte: FINITIONS[cle]?.hex ?? '', estAllumee: couleur === cle })),
      ...Object.entries(COULEURS).map(([cle, c]) => habit(`couleur:${cle}`, c.nom, { teinte: c.hex, estAllumee: couleur === cle })),
      habit(`couleur:${DU_THEME}`, 'Celle du thème', { signe: '🌌', estAllumee: couleur === DU_THEME }),
    ]
  }
  const endroit = ENDROITS.find(e => e === rayon)

  if (endroit !== undefined) {
    return [
      RETOUR,
      habit(`${endroit}:`, 'Rien', { estAllumee: tenue[endroit] === undefined }),
      ...aLui(endroit, Object.keys(COSMETIQUES[endroit])).map(cle => habit(`${endroit}:${cle}`, COSMETIQUES[endroit][cle]?.nom ?? cle, { estAllumee: tenue[endroit] === cle })),
    ]
  }
  const tenues = aLui('tenue', Object.keys(TENUES))
  const estNeuf = (genres: readonly string[]) => jeu.neufs.some(g => genres.includes(g.split(':')[0] ?? ''))

  return [
    habit('tenue:hasard', 'Au hasard', { signe: '🎲' }),
    ...(tenues.length > 0 ? [{ cle: 'rayon-tenues', nom: 'Tenues', signe: '👔', rayon: 'tenues', reste: true, estNeuf: estNeuf(['tenue']) }] : []),
    // Ce qu'il porte à cet endroit, sinon le nom de l'endroit.
    ...ENDROITS.map((e): Case => {
      const porte = COSMETIQUES[e][tenue[e] ?? '']

      return { cle: `rayon-${e}`, nom: EMPLACEMENTS[e], signe: SIGNES[e], rayon: e, reste: true, estAllumee: porte !== undefined, estNeuf: estNeuf([e]), ...(porte !== undefined && { detail: porte.nom }) }
    }),
    { cle: 'rayon-couleur', nom: 'Couleur', signe: '🖌️', rayon: 'couleur', reste: true, estNeuf: estNeuf(['couleur']) },
    ...(Object.keys(tenue).length > 0 ? [habit('tenue:', 'Tout enlever', { signe: '🚿' })] : []),
  ]
}

export function casesDe(page: Page, v: Contenu): Case[] {
  switch (page) {
    case 'objets':
      return casesObjets(v)
    case 'jeux':
      return (Object.keys(JEUX) as NomJeu[])
        .filter(cle => v.ouverts.has(`jeu:${cle}`))
        .map(cle => ({ cle, nom: JEUX[cle].nom, signe: JEUX[cle].signe, detail: JEUX[cle].aide, demande: { salle: cle }, estNeuf: v.jeu.neufs.includes(`jeu:${cle}`) }))
    case 'tenue':
      return casesTenue(v)
    case 'caractere':
      return (Object.keys(TEMPERAMENTS) as Temperament[]).map(cle => ({ cle, nom: TEMPERAMENTS[cle].nom, signe: TEMPERAMENTS[cle].signe, estAllumee: cle === v.temperament, demande: { temperament: cle }, reste: true }))
    case 'objectifs':
      return [
        ...v.jeu.semaine.map((o): Case => ({ cle: `semaine-${o.defi}`, nom: o.nom, signe: '🗓️', detail: o.texte, compte: o.compte, part: o.part, estEcrit: true, demande: { ouvrir: 'objectifs' } })),
        ...v.jeu.proches.map((o): Case => ({ cle: o.defi, nom: o.nom, signe: o.signe, detail: o.texte, compte: o.compte, part: o.part, estEcrit: true, demande: { ouvrir: 'objectifs' } })),
        { cle: 'tous', nom: 'Tous les objectifs', signe: '🏆', detail: 'Et ce qu’ils font gagner.', demande: { ouvrir: 'objectifs' } },
      ]
    case 'plus':
      return [
        ...(v.caches > 0 ? [{ cle: 'rappeler', nom: 'Rappeler', signe: '👶', demande: { rappeler: true } }] : []),
        { cle: 'themes', nom: 'Thèmes', signe: '🌌', demande: { ouvrir: 'themes' } },
        { cle: 'garde-robe', nom: 'Garde-robe', signe: '👔', demande: { ouvrir: 'tenue' } },
        { cle: 'affichage', nom: 'Jauges', signe: '📊', demande: { ouvrir: 'infos' } },
        { cle: 'bilan', nom: 'Bilan', signe: '📈', demande: { ouvrir: 'bilan' } },
        { cle: 'reglages', nom: 'Réglages', signe: '⚙️', demande: { ouvrir: 'claude' } },
      ]
  }
}

/** La taille voulue d'une case ; en large, elles se partagent toute la place. */
const FORMATS = { case: { l: 13 }, large: { l: 28 } }
/** La hauteur d'une case : au moins de quoi lire deux lignes, et plus quand la fenêtre est haute. */
const HAUTEURS = { min: 3.05, max: 3.5 }
const formatDe = (page: Page) => (page === 'objectifs' || page === 'jeux' ? FORMATS.large : FORMATS.case)
const RANGEES = 3
/** Au-delà, sur un très grand écran, les cases seraient trop loin les unes des autres. */
const LARGE_MAX = 130
const ONGLET_H = 2
const PIED_H = 1.5
const BORD = 0.6
const CROIX = 3.4
/** Une case plus basse ne se lit plus. */
const CASE_MIN = 1.7

export type Carre = { x: number; y: number; l: number; h: number }
export const estDans = (c: Carre, x: number, y: number) => x >= c.x && x <= c.x + c.l && y >= c.y && y <= c.y + c.h

/** Le rappel posé au-dessus de lui, tant que le menu n'a jamais servi. */
export const boutonDe = (bot: Place): Carre => ({ x: bot.x + 0.2, y: Math.max(0, bot.y - 1.7), l: TAILLE.l * bot.s + 1, h: 1.7 })

export type Menu = {
  cadre: Carre
  /** À gauche, l'endroit où il se tient, avec au-dessus de lui son rang dans le jeu. */
  vitrine: Carre
  onglets: Carre[]
  fermer: Carre
  /** Chaque case visible, avec son rang dans la page. */
  cases: (Carre & { rang: number })[]
  pied: Carre
  /** Page d'avant, page d'après, quand tout ne tient pas. */
  fleches: readonly [Carre, Carre] | null
  lot: number
  lots: number
}

/** Combien de cases tiennent, et leur taille ; `null` quand le menu n'a pas la place. */
export function grilleDe(bot: Place, r: Region, page: Page): { gauche: number; large: number; colonnes: number; rangees: number; l: number; h: number; places: number } | null {
  const gauche = bot.x + TAILLE.l * bot.s + 2.6
  const large = Math.min(LARGE_MAX, r.columns)
  const voulu = formatDe(page)
  const [l, h] = [large - gauche - 2 * BORD, r.rows - ONGLET_H - PIED_H - 2 * BORD]
  const colonnes = Math.floor(l / voulu.l)
  const rangees = Math.min(RANGEES, Math.max(1, Math.floor(h / HAUTEURS.min)))

  return l < 2 * FORMATS.case.l || h < CASE_MIN ? null : { gauche, large, colonnes: Math.max(1, colonnes), rangees, l: l / Math.max(1, colonnes), h: Math.min(HAUTEURS.max, h / rangees), places: Math.max(1, colonnes) * rangees }
}

/** Le menu, de toute la largeur, par-dessus le reste : lui à gauche, comme dans une vitrine, et les cases à sa droite. */
export function menuDe(bot: Place, r: Region, page: Page, combien: number, lotVoulu: number): Menu | null {
  const g = grilleDe(bot, r, page)

  if (g === null) {
    return null
  }
  // Toujours la même hauteur, pour que le cadre ne saute pas d'une page à l'autre.
  const h = Math.min(r.rows, Math.max(ONGLET_H + PIED_H + 2 * BORD + RANGEES * HAUTEURS.max, TAILLE.h * bot.s + 1))
  const cadre = { x: 0, y: r.rows - h, l: g.large, h }
  const x = g.gauche + BORD
  const y = cadre.y + BORD
  const lots = Math.max(1, Math.ceil(combien / g.places))
  const lot = ((lotVoulu % lots) + lots) % lots
  const onglet = (g.large - x - BORD - CROIX) / NOMS_PAGES.length
  const pied = { x, y: cadre.y + h - BORD - PIED_H + 0.2, l: g.large - x - BORD, h: PIED_H - 0.2 }

  return {
    cadre,
    vitrine: { x: 0, y: cadre.y, l: g.gauche, h },
    onglets: NOMS_PAGES.map((_, i) => ({ x: x + i * onglet, y, l: onglet - 0.4, h: ONGLET_H - 0.4 })),
    fermer: { x: g.large - BORD - CROIX + 0.4, y, l: CROIX - 0.4, h: ONGLET_H - 0.4 },
    cases: Array.from({ length: Math.min(g.places, combien - lot * g.places) }, (_, i) => ({
      x: x + (i % g.colonnes) * g.l + 0.2,
      y: y + ONGLET_H + Math.floor(i / g.colonnes) * g.h + 0.1,
      l: g.l - 0.4,
      h: g.h - 0.2,
      rang: lot * g.places + i,
    })),
    pied,
    fleches: lots > 1 ? [{ ...pied, x: pied.x + pied.l - 13, l: 4 }, { ...pied, x: pied.x + pied.l - 4, l: 4 }] : null,
    lot,
    lots,
  }
}

/** Ce qu'on lit au pied de la page : où en est la collection. */
export const PIEDS: Partial<Record<Page, { modele: string; genres: readonly string[] }>> = {
  objets: { modele: 'Objets : {n} sur {tous}', genres: ['objet'] },
  tenue: { modele: 'Cosmétiques : {n} sur {tous}', genres: [...ENDROITS, 'couleur'] },
  jeux: { modele: 'Jeux : {n} sur {tous}', genres: ['jeu'] },
}
