// Quand l'ordinateur est débordé, l'app retire les dessins vivants qui tardent à répondre, écrit une erreur à leur place,
// et n'y revient jamais. Ici, on les enlève tout de suite, puis on les redemande sous une autre clé : ce sont de nouveaux dessins.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Secours } from '../types'

export const SECOURS: Secours = { n: 0, enPanne: false, pannes: [] }
const secours = atom({ plugin: 'code-companion', key: 'secours' } as const, SECOURS, { shape: 'secours-1' })

/** Le temps laissé à l'ordinateur pour souffler : plus long à chaque panne rapprochée. */
export const PAUSES_MS = [3000, 8000, 20_000, 60_000] as const
/** Passé ce temps sans panne, on repart de la pause la plus courte. */
const RAPPROCHEES_MS = 3 * 60_000
const GARDEES = 20

export const pauseApres = (pannes: readonly { quand: number }[], maintenant: number) => PAUSES_MS[Math.min(PAUSES_MS.length, Math.max(1, pannes.filter(p => maintenant - p.quand < RAPPROCHEES_MS).length)) - 1] ?? PAUSES_MS[0]

async function revenir($: EngineInterface) {
  await update($, secours, s => ({ ...s, n: s.n + 1, enPanne: false }))
}

/** Un dessin est tombé. Ils partagent le même cadre : les autres tombent avec lui, et ne comptent pas comme d'autres pannes. */
export async function secourir($: EngineInterface, quoi: string, pourquoi: string) {
  const avant = await read($, secours)

  if (avant.enPanne) {
    return
  }
  const quand = await $.clock.now()
  const pannes = [...avant.pannes, { quand, quoi, pourquoi: pourquoi.slice(0, 120) }].slice(-GARDEES)
  await update($, secours, s => ({ ...s, enPanne: true, pannes }))
  $.clock.after(pauseApres(pannes, quand), () => revenir($))
}

/** Au démarrage : la minuterie d'une pause en cours n'a pas survécu à un rechargement. */
export async function oublierPanne($: EngineInterface) {
  if ((await read($, secours)).enPanne) {
    await revenir($)
  }
}

/** La clé d'un dessin, ou `null` pendant la pause : alors il ne se dessine pas. */
export async function dessinsPrets($: EngineInterface): Promise<((cle: string) => string) | null> {
  const { n, enPanne } = await read($, secours)

  return enPanne ? null : cle => (n === 0 ? cle : `${cle}-${n}`)
}

export async function pannesDe($: EngineInterface) {
  return (await read($, secours)).pannes
}
