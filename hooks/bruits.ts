import type { Pose } from './bot'
import { estGadget, GADGETS } from './gadgets'
import { estVoyage, NOMS_VOYAGES } from './voyages'

/** Les fichiers de `sons/` ; chacun existe aussi en plus aigu, pour les petits, sauf l'arrivée et le départ. */
export const BRUITS = ['pique', 'attrape', 'lance', 'tombe', 'parachute', 'pop', 'fusee', 'eclair', 'caresse', 'secoue', 'blague', 'vexe', ...NOMS_VOYAGES] as const
export const VA_ET_VIENT = ['arrive', 'part'] as const

// Un objet et un voyage ont chacun le leur, à leur nom.
const PAR_POSE: Partial<Record<Pose, (typeof BRUITS)[number]>> = {
  pique: 'pique',
  tenu: 'attrape',
  lance: 'lance',
  sonne: 'tombe',
  parachute: 'parachute',
  fusee: 'fusee',
  eclair: 'eclair',
  caresse: 'caresse',
  secoue: 'secoue',
  blague: 'blague',
  vexe: 'vexe',
}

/** Le bruit d'un changement de pose, s'il en fait un. */
export function bruitDe(avant: Pose, apres: Pose, estEnJeu: boolean): string | null {
  if (apres === 'lance' && avant === 'ballon') {
    return 'pop'
  }

  // Une sous-discussion en panne a aussi l'air sonnée, mais elle n'est pas tombée.
  if ((apres === 'sonne' && !estEnJeu) || (apres === 'tenu' && (avant === 'plafond' || avant === 'secoue'))) {
    return null
  }

  return estGadget(apres) || estVoyage(apres) ? apres : (PAR_POSE[apres] ?? null)
}

/** Ceux des mini-jeux et du menu. */
export const JEUX = ['clic', 'tic', 'tac', 'point', 'rate', 'miam', 'aie', 'tape', 'saut', 'gagne', 'perdu'] as const
/** Ceux des scènes, quand un petit s'en va. */
export const COUPS = ['pan', 'boum', 'ding', 'boing', 'chute', 'ovni', 'photo', 'gong', 'glisse', 'splat'] as const
const CONNUS = new Set<string>([...VA_ET_VIENT, ...BRUITS, ...BRUITS.map(b => `petit-${b}`), ...Object.keys(GADGETS), ...JEUX, ...COUPS])
export const estBruit = (v: unknown): v is string => typeof v === 'string' && CONNUS.has(v)
