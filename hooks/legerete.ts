import type { Mouvement } from '../types'

/**
 * Ce que coûtent les mouvements. Un décor qui glisse en continu fait repeindre toute la fenêtre soixante fois par
 * seconde, flou compris ; par petits paliers, douze fois suffisent, et l'œil ne voit pas la différence.
 */
type Poids = {
  nom: string
  /** Les images par seconde du décor ; `null` le laisse glisser, 0 l'arrête. */
  decor: number | null
  /** Une image sur combien de pas de 40 ms, pour les bots : occupés, au calme, endormis. */
  occupe: number
  calme: number
  dodo: number
  /** Combien de fois moins d'images quand une autre fenêtre est devant : elle peut n'en cacher qu'un bout. */
  derriere: number
}

export const MOUVEMENTS: Record<Mouvement, Poids> = {
  fluide: { nom: 'Fluides', decor: null, occupe: 1, calme: 2, dodo: 3, derriere: 1 },
  equilibre: { nom: 'Équilibrés', decor: 12, occupe: 2, calme: 3, dodo: 5, derriere: 1.5 },
  leger: { nom: 'Légers', decor: 0, occupe: 4, calme: 8, dodo: 12, derriere: 4 },
}

/** Une image sur combien de pas, selon ce qu'il fait et la fenêtre qui est devant. */
export const cadenceDe = (mouvement: Mouvement, quoi: 'occupe' | 'calme' | 'dodo', estDevant: boolean) =>
  Math.round(MOUVEMENTS[mouvement][quoi] * (estDevant ? 1 : MOUVEMENTS[mouvement].derriere))

export const estMouvement = (v: unknown): v is Mouvement => typeof v === 'string' && Object.hasOwn(MOUVEMENTS, v)

/** Combien de morceaux compte chaque boucle : les paliers se répètent dans chacun. */
function morceaux(svg: string): Map<string, number> {
  const combien = new Map<string, number>()

  for (const [, nom = '', corps = ''] of svg.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
    const reperes = corps.match(/(?:\d+(?:\.\d+)?%|from|to)(?=\s*[,{])/g)?.length ?? 1
    combien.set(nom, Math.max(1, reperes - 1))
  }

  return combien
}

/** Le même décor, à `images` par seconde, ou arrêté. Chaque boucle est écrite `animation:nom 12s linear …`. */
export function alleger(svg: string, images: number | null): string {
  if (images === null) {
    return svg
  }
  const combien = morceaux(svg)

  return svg.replace(/(animation:\s*|,\s*)([\w-]+) ([\d.]+)s (linear|ease-in-out|ease-in|ease-out|ease)\b/g, (_, avant: string, nom: string, duree: string, allure: string) =>
    images === 0 ? `${avant}${nom} ${duree}s ${allure} paused` : `${avant}${nom} ${duree}s steps(${Math.max(1, Math.round((Number(duree) * images) / (combien.get(nom) ?? 1)))})`,
  )
}

const faits = new Map<string, string>()

/** Le décor d'un thème, allégé une seule fois. */
export function decorLeger(cle: string, svg: string, mouvement: Mouvement): string {
  const ou = `${cle} ${mouvement}`
  const fait = faits.get(ou) ?? alleger(svg, MOUVEMENTS[mouvement].decor)
  faits.set(ou, fait)

  return fait
}
