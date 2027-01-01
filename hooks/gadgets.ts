import type { Allure, Pixel } from './bot'
import { ATELIER } from './gadgets-atelier'
import { COSY } from './gadgets-cosy'
import { DEHORS } from './gadgets-dehors'
import { MIAM } from './gadgets-miam'
import { adoucir, CALME, type Famille, FAMILLES, grandir, type Objet } from './gadgets-outils'
import { SCENE } from './gadgets-scene'
import { SPORT } from './gadgets-sport'

const TOUS = { ...MIAM, ...SPORT, ...SCENE, ...ATELIER, ...DEHORS, ...COSY } satisfies Record<string, Objet>
export type Gadget = keyof typeof TOUS

/** Ce qu'on peut lui donner. Un fichier par famille ; le modèle d'un objet est dans `gadgets-outils.ts`. */
export const GADGETS: Record<Gadget, Objet> = TOUS
export const NOMS_GADGETS = Object.keys(GADGETS) as Gadget[]
export const estGadget = (v: unknown): v is Gadget => typeof v === 'string' && Object.hasOwn(GADGETS, v)

export const NOMS_FAMILLES = Object.keys(FAMILLES) as Famille[]
export const deFamille = (f: Famille): Gadget[] => NOMS_GADGETS.filter(g => GADGETS[g].famille === f)

/** Le temps de sortir l'objet, et de le ranger. */
export const SORTIR_MS = 240
export const RANGER_MS = 300
const ancreDe = ({ ancre }: Objet, a: Allure): readonly [number, number] => ancre ?? [16.5 + a.dx, 10 - a.droit * 0.5]

/** Jamais d'apparition sèche : il part du repos et y revient, et l'objet grandit puis rapetisse. */
export const allureGadget = (g: Gadget, d: number): Partial<Allure> => adoucir(GADGETS[g].allure(d), Math.min(d / SORTIR_MS, (GADGETS[g].dureeMs - d) / RANGER_MS))

const ranger = (o: Objet, dessin: readonly Pixel[], d: number, a: Allure): Pixel[] => {
  const k = Math.min(1, d / SORTIR_MS, (o.dureeMs - d) / RANGER_MS)

  return (k >= 1 ? [...dessin] : grandir(dessin, Math.max(0, k * (2 - k)), ancreDe(o, a)))
    // Rien ne passe sous la barre.
    .map(([x, y, l, h, c]): Pixel => [x, y, l, Math.min(h, 16.4 - y), c])
    .filter(([, , l, h]) => l > 0.02 && h > 0.02)
}

export const objetsGadget = (g: Gadget, d: number, a: Allure, peau: string): Pixel[] => ranger(GADGETS[g], GADGETS[g].devant(d, a, peau), d, a)
export const derriereGadget = (g: Gadget, d: number, a: Allure): Pixel[] => ranger(GADGETS[g], GADGETS[g].derriere?.(d, a) ?? [], d, a)

/** Plus haut que ça, c'est qu'il s'envole exprès. */
const HAUT_MAX = 8
const hauts = new Map<Gadget, number>()

/** De combien l'objet, ou lui, dépasse au-dessus de sa grille, en carrés ; mesuré une seule fois. */
export function hautDe(g: Gadget): number {
  const connu = hauts.get(g)

  if (connu !== undefined) {
    return connu
  }
  let haut = 0

  for (let d = 0; d <= GADGETS[g].dureeMs; d += 80) {
    const a: Allure = { ...CALME, ...allureGadget(g, d) }
    const dessus = [...objetsGadget(g, d, a, '#000'), ...derriereGadget(g, d, a)].map(([, y]) => y)
    haut = Math.max(haut, -Math.min(16 - 14.7 * a.haut + a.dy, ...dessus))
  }
  hauts.set(g, Math.min(HAUT_MAX, haut))

  return Math.min(HAUT_MAX, haut)
}
