import type { Effort, Geste, Humeur, Temperament } from '../types'
import { ATTENTE } from './attitudes/attente'
import { DODO } from './attitudes/dodo'
import { EFFORTS } from './attitudes/effort'
import { FETE } from './attitudes/fete'
import { RECHERCHE } from './attitudes/recherche'
import { RECU } from './attitudes/recu'
import { REPOS } from './attitudes/repos'
import { TRAVAIL } from './attitudes/travail'
import { CARACTERES } from './attitudes/travail-caracteres'
import type { Allure, Pixel } from './bot'

/**
 * Une autre façon de vivre une humeur : travailler, attendre, dormir, fêter… L'attitude d'origine est toujours
 * possible, et s'appelle CLASSIQUE. Une variante vaut pour une humeur, et pour un seul geste si elle en donne un.
 * Son dessin entre et sort tout seul en douceur. `t` est l'horloge, accélérée par l'effort et le caractère : pour
 * les gestes vifs. `depuis` compte depuis le début de la variante : pour raconter une histoire.
 */
export type Variante = {
  cle: string
  pose: Humeur
  geste?: Geste
  /** Seulement pour ces tempéraments, ou ces niveaux d'effort ; pour tous sinon. Le maximum doit être nommé. */
  temperaments?: readonly Temperament[]
  efforts?: readonly Effort[]
  /** Ses chances d'être tirée, 1 par défaut. */
  poids?: number
  /** La durée d'un tour, mesurée avec `depuis` : il ne s'arrête pas au milieu. Une fête ne fait qu'un tour. */
  boucleMs?: number
  allure: (t: number, depuis: number) => Partial<Allure>
  devant?: (t: number, depuis: number, a: Allure, peau: string) => Pixel[]
  derriere?: (t: number, depuis: number, a: Allure, peau: string) => Pixel[]
}

export const CLASSIQUE = ''

export const VARIANTES: readonly Variante[] = [...TRAVAIL, ...RECHERCHE, ...EFFORTS, ...CARACTERES, ...ATTENTE, ...REPOS, ...DODO, ...FETE, ...RECU]

export const varianteDe = (cle: string | undefined, pose: string, geste: Geste): Variante | undefined =>
  cle === undefined || cle === CLASSIQUE ? undefined : VARIANTES.find(v => v.cle === cle && v.pose === pose && (v.geste === undefined || v.geste === geste))

export type Situation = { pose: Humeur; geste: Geste; temperament: Temperament; effort: Effort }

/**
 * L'attitude qu'il prend maintenant. `dernieres` : celles déjà vues dans cette humeur, la plus récente d'abord ;
 * la dernière ne revient jamais aussitôt, et les deux tiers vus le plus récemment laissent la place aux autres.
 */
export function choisirVariante(quoi: Situation | (Omit<Situation, 'pose'> & { pose: string }), dernieres: string | readonly string[], hasard: () => number): string {
  const possibles = VARIANTES.filter(
    v =>
      v.pose === quoi.pose &&
      (v.geste === undefined || v.geste === quoi.geste) &&
      (v.temperaments?.includes(quoi.temperament) ?? true) &&
      (v.efforts?.includes(quoi.effort) ?? (quoi.pose !== 'travail' || quoi.effort !== 'max')),
  )
  const toutes = [{ cle: CLASSIQUE, poids: 1 }, ...possibles.map(v => ({ cle: v.cle, poids: v.poids ?? 1 }))]
  const vues = [...new Set(typeof dernieres === 'string' ? [dernieres] : dernieres)].filter(cle => toutes.some(c => c.cle === cle))
  const lassantes = vues.slice(0, Math.min(toutes.length - 1, Math.max(1, Math.floor((toutes.length * 2) / 3))))
  const choix = toutes.filter(c => !lassantes.includes(c.cle))
  let de = hasard() * choix.reduce((n, c) => n + c.poids, 0)

  for (const c of choix) {
    de -= c.poids

    if (de < 0) {
      return c.cle
    }
  }

  return choix.at(-1)?.cle ?? CLASSIQUE
}

/** Une attitude en train d'être jouée. `debut` : le début de son histoire ; `entree` : quand on la voit arriver. */
type Jouee = { cle: string; pose: Humeur; geste: Geste; debut: number; entree: number; fin: number }

/** Ce qu'il fait, ce qu'il range avant, et sa mémoire : les attitudes déjà vues, et l'ouvrage laissé pour un autre geste. */
export type Acte = Jouee & { pour: string; avant: Jouee | null; vues: Record<string, readonly string[]>; laisses: Record<string, Jouee & { quitte: number }> }

/** Le temps qu'il garde une attitude : au moins ça, au plus le double. */
const DUREE_MS = 22_000
/** Une fête dure un tour ; ensuite, il se repose. */
const FETE_MS = 5600
/** Le temps de ranger, puis de sortir la suite ; un message qui arrive le presse. */
const passage = (pose: Humeur) => (pose === 'recu' ? { sortie: 200, entree: 240 } : { sortie: 320, entree: 480 })
/** Un ouvrage laissé n'est repris que s'il lui reste ce temps-là, et s'il ne l'a pas oublié. */
const RESTE_MS = 4000
const OUBLI_MS = 45_000
const MEMOIRE = 30

export const ACTE: Acte = { cle: CLASSIQUE, pose: 'repos', geste: 'pense', debut: 0, entree: 0, fin: 0, pour: '', avant: null, vues: {}, laisses: {} }

/** La suite de ce qu'il fait : la même chose, ou une autre attitude quand l'humeur change ou qu'il s'en lasse. */
export function suivreActe(acte: Acte, quoi: Situation, t: number, hasard: () => number): Acte {
  const pour = `${quoi.pose} ${quoi.pose === 'travail' ? `${quoi.geste} ${quoi.effort === 'max'}` : ''} ${quoi.temperament}`
  const estAutre = pour !== acte.pour

  if (!estAutre && t < acte.fin) {
    return acte
  }
  const { pour: avantPour, avant: _, vues, laisses, ...courante } = acte
  const estPremier = avantPour === ''
  const entree = estPremier ? t : t + passage(quoi.pose).sortie
  const avant = estPremier ? null : courante
  // En plein travail, il passe d'un geste à l'autre : il retrouve chaque ouvrage où il l'avait laissé.
  const gardes = estAutre && acte.pose === 'travail' ? { ...laisses, [avantPour]: { ...courante, quitte: t } } : laisses
  const laisse = estAutre && quoi.pose === 'travail' ? laisses[pour] : undefined

  if (laisse !== undefined && t - laisse.quitte < OUBLI_MS && laisse.fin - laisse.quitte > RESTE_MS) {
    const { quitte, debut, fin, ...reste } = laisse

    return { ...reste, debut: debut + entree - quitte, fin: fin + entree - quitte, entree, pour, avant, vues, laisses: gardes }
  }
  const pose = quoi.pose === 'fini' && !estAutre ? 'repos' : quoi.pose
  const registre = pose === 'travail' ? `${pose} ${quoi.geste}` : pose
  const cle = choisirVariante({ ...quoi, pose }, vues[registre] ?? [], hasard)
  const boucle = varianteDe(cle, pose, quoi.geste)?.boucleMs
  const envie = DUREE_MS * (1 + hasard())
  const duree = pose === 'fini' ? (boucle ?? FETE_MS) : boucle === undefined ? envie : boucle * Math.max(1, Math.round(envie / boucle))

  return { cle, pose, geste: quoi.geste, debut: entree, entree, fin: entree + duree, pour, avant, vues: { ...vues, [registre]: [cle, ...(vues[registre] ?? [])].slice(0, MEMOIRE) }, laisses: gardes }
}

/** Il passe d'une attitude à l'autre : même endormi, ça se dessine aussi souvent qu'au travail. */
export const estEnPassage = (acte: Acte, t: number) => t < acte.entree + passage(acte.pose).entree

const doux = (p: number) => p * p * (3 - 2 * p)

/** Ce qu'on en voit à l'instant `t` ; `retour` est le moment où il est revenu à son humeur, après un jeu ou un vol. */
export function vueActe(acte: Acte, t: number, retour: number) {
  const { avant } = acte
  const sort = avant !== null && t < acte.entree
  const { cle, pose, geste, debut } = sort ? avant : acte
  const ms = passage(acte.pose)
  const part = sort ? (acte.entree - t) / ms.sortie : (t - Math.max(acte.entree, retour)) / ms.entree

  return { pose, geste, variante: cle, depuis: Math.max(0, t - debut), part: doux(Math.min(1, Math.max(0, part))) }
}

/** Une allure à moitié prise : chaque geste part du repos. */
export function entrer(a: Partial<Allure> | undefined, part: number): Partial<Allure> {
  if (a === undefined || part >= 1) {
    return a ?? {}
  }
  const vers = (v: number, repos: number) => repos + (v - repos) * part
  const nombres = Object.fromEntries(
    (Object.entries(a) as [keyof Allure, unknown][]).flatMap(([k, v]) => (typeof v === 'number' ? [[k, vers(v, k === 'large' || k === 'haut' || k === 'yeux' ? 1 : 0)]] : [])),
  ) as Partial<Allure>

  return { ...a, ...nombres, sourit: a.sourit === true && part > 0.5, estSonne: a.estSonne === true && part > 0.5, ...(a.pattes !== undefined && { pattes: [a.pattes[0] * part, a.pattes[1] * part, a.pattes[2] * part, a.pattes[3] * part] as const }) }
}

/** Ce qu'il sort ou range grandit et rétrécit depuis ses pattes. */
export const grandir = (dessin: Pixel[], part: number): Pixel[] =>
  part >= 1 ? dessin : part < 0.03 ? [] : dessin.map(([x, y, l, h, c]) => [10 + (x - 10) * part, 15 + (y - 15) * part, l * part, h * part, c])
