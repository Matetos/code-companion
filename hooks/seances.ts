import type { EngineInterface } from 'claude-code'

import type { Seance } from '../types'
import { maisonDe } from './perso'

// Claude Code tient ici une fiche par discussion ouverte. Ce n'est pas documenté : sans elle, le mod
// se passe du nom, sans erreur.
const FICHES = '.claude/sessions'

export function lireFiche(texte: string): Seance | null {
  try {
    const f = JSON.parse(texte) as Record<string, unknown>

    if (typeof f.sessionId !== 'string') {
      return null
    }
    const etat = f.status === 'busy' || f.status === 'waiting' ? f.status : 'idle'

    return {
      id: f.sessionId,
      nom: typeof f.name === 'string' ? f.name : '',
      dossier: typeof f.cwd === 'string' ? f.cwd : '',
      etat,
      depuis: typeof f.statusUpdatedAt === 'number' ? f.statusUpdatedAt : 0,
    }
  } catch {
    // Une fiche en cours d'écriture : la prochaine lecture l'aura.
    return null
  }
}

/** La fiche de cette discussion, une fois trouvée : relire celles de toutes les autres coûterait cher. */
let mienne = ''

/** La fiche de la discussion `id`, la plus fraîche s'il y en a plusieurs. */
export async function lireSeance($: EngineInterface, id: string): Promise<Seance | undefined> {
  const lire = (ou: string) => $.fs.read(ou).then(lireFiche, () => null)
  const connue = mienne === '' ? null : await lire(mienne)

  if (connue?.id === id) {
    return connue
  }
  const ou = `${await maisonDe($)}/${FICHES}`
  let noms: string[]
  try {
    noms = (await $.fs.list(ou)).map(f => f.name).filter(n => /^\d+\.json$/.test(n))
  } catch {
    return undefined
  }
  let trouvee: Seance | undefined

  for (const n of noms) {
    const f = await lire(`${ou}/${n}`)

    if (f?.id === id && f.depuis >= (trouvee?.depuis ?? -1)) {
      trouvee = f
      mienne = `${ou}/${n}`
    }
  }

  return trouvee
}
