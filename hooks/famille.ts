import type { EngineInterface } from 'claude-code'

import type { Petit } from '../types'
import { maison, type Region, TAILLE } from './marche'

/** La taille d'un petit, par rapport au grand. */
export const ECHELLE = 0.45
/** Un petit tout seul dans sa discussion : plus petit que le grand, mais pas autant qu'à côté de lui. */
export const SEUL = 0.72
/** D'où ils sortent, et où ils se cachent : derrière le grand. */
export const NID = 6
/** Le vide entre le grand et le premier, puis entre deux petits. */
const APRES_LUI = 2.8
const ENTRE_EUX = 0.5
const MAX = 8

/** Le haut d'un petit posé sur la barre. */
export const solDe = (r: Region, petit = ECHELLE) => () => Math.max(0, r.rows - TAILLE.h * petit)

/** À partir de cette largeur, les jauges sont affichées. */
export const LARGE = 60

/** Les places à côté du grand, de gauche à droite, jusqu'aux jauges, qui prennent `reserve` cellules. */
export const placesDe = (columns: number, reserve: number, petit = ECHELLE, grand = 1) => {
  const fin = columns - reserve
  const large = TAILLE.l * petit
  const premier = maison({ columns, rows: 0 }).x + TAILLE.l * grand + APRES_LUI

  return Array.from({ length: MAX }, (_, i) => premier + i * (large + ENTRE_EUX)).filter(x => x + large <= fin)
}

const URGENCE: Record<Petit['etat'], number> = { attente: 0, souci: 1, travail: 2, fini: 3, dodo: 4 }

/** S'il n'y a pas la place pour tous, les plus pressés restent, sans changer d'ordre. */
export function choisir<P extends Petit>(petits: readonly P[], places: number): P[] {
  const gardes = new Set([...petits].sort((a, b) => URGENCE[a.etat] - URGENCE[b.etat]).slice(0, places))

  return petits.filter(p => gardes.has(p))
}

type Ligne = { sessionId?: unknown; title?: unknown; state?: unknown; live?: unknown; isRunning?: unknown; isArchived?: unknown; nestedUnder?: unknown; startedBy?: unknown }

const etatDe = (l: Ligne): Petit['etat'] => {
  switch (l.state) {
    case 'working':
      return 'travail'
    case 'needs_input':
      return 'attente'
    case 'failed':
      return 'souci'
    case 'unread':
      return 'fini'
    default:
      return l.isRunning === true ? 'travail' : 'dodo'
  }
}

/** Les sous-discussions de `moi` dans la liste de l'app : celles qui travaillent ou qui ont besoin de toi. Les autres ont fini. */
export function lirePetits(texte: string, moi: string, avant: readonly Petit[] = []): Petit[] {
  let lignes: unknown
  try {
    lignes = JSON.parse(texte)
  } catch {
    return [...avant]
  }

  if (!Array.isArray(lignes)) {
    return [...avant]
  }
  const lus = (lignes as Ligne[]).flatMap((l): Petit[] => {
    const etat = etatDe(l)
    const parent = typeof l.nestedUnder === 'string' ? l.nestedUnder : l.startedBy

    return typeof l.sessionId === 'string' && parent === moi && l.isArchived !== true && etat !== 'fini' && etat !== 'dodo'
      ? [{ id: l.sessionId, nom: typeof l.title === 'string' ? l.title : '', etat }]
      : []
  })
  // L'app donne la plus récente d'abord, et cet ordre change sans arrêt : chacun garde donc sa place.
  const rang = new Map(avant.map((p, i) => [p.id, i]))

  return lus.reverse().sort((a, b) => (rang.get(a.id) ?? avant.length) - (rang.get(b.id) ?? avant.length))
}

/** Demande à l'app les sous-discussions de celle-ci ; rien en dehors de l'app de bureau. */
export async function demanderPetits($: EngineInterface, avant: readonly Petit[]): Promise<Petit[]> {
  try {
    const moi = await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')

    if (moi === undefined) {
      return []
    }
    const { content, isError } = await $.mcp.call('ccd_session_mgmt', 'list_sessions', { linked: true, limit: 60 })
    const texte = content.map(b => (b.type === 'text' ? String(b.text) : '')).join('')

    return isError ? [...avant] : lirePetits(texte, moi, avant)
  } catch {
    // Une app sans cette liste : le grand bot reste seul.
    return [...avant]
  }
}

/** De quelle discussion vient celle-ci : `null` si elle se suffit à elle-même, `undefined` si l'app ne répond pas. */
export async function demanderMere($: EngineInterface): Promise<string | null | undefined> {
  try {
    const moi = await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')

    if (moi === undefined) {
      return null
    }
    const { content, isError } = await $.mcp.call('ccd_session_mgmt', 'get_session', { session_id: moi })

    return isError ? undefined : lireMere(content.map(b => (b.type === 'text' ? String(b.text) : '')).join(''))
  } catch {
    return undefined
  }
}

/** Une discussion détachée de celle qui l'a lancée redevient une grande. */
export function lireMere(texte: string): string | null | undefined {
  try {
    const lu = JSON.parse(texte) as { parentSessionId?: unknown; detached?: unknown }

    return typeof lu.parentSessionId === 'string' && lu.detached !== true ? lu.parentSessionId : null
  } catch {
    return undefined
  }
}
