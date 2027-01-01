import type { Allure, Pixel, Pose } from '../bot'
import type { Caractere } from '../temperaments'
import { BLANC, coeur, colle, NOIR, onde } from './outils'

/** Là où un cœur peut lui échapper. */
const COEURS: readonly Pose[] = ['repos', 'travail', 'fini', 'dodo', 'recu', 'pique']

function allure(pose: Pose, a: Allure, t: number): Partial<Allure> {
  // De grands yeux, et il se balance un peu, comme s'il berçait quelqu'un.
  const yeux = a.yeux < 0.3 || a.yeux > 1.25 ? a.yeux : a.yeux * 1.18

  return { yeux, ...((pose === 'repos' || pose === 'attente') && { dx: a.dx + 0.4 * onde(t, 3400), large: a.large * (1 + 0.012 * onde(t, 1700)) }) }
}

function devant(pose: Pose, t: number, a: Allure, estPetit = false): Pixel[] {
  const x = a.rx * 0.5
  const rouge = pose === 'caresse' || a.sourit ? '#ff6f93' : '#ff8ba6'
  const joues: Pixel[] = [[4.4 + x, 9.9, 2.4, 1.6, rouge], [13.2 + x, 9.9, 2.4, 1.6, rouge]]
  const sourire: Pixel[] = estPetit ? [] : [[8.6 + x, 10.3, 0.6, 0.7, NOIR], [9.1 + x, 10.9, 1.8, 0.55, NOIR], [10.8 + x, 10.3, 0.6, 0.7, NOIR]]
  // Une lumière dans chaque œil, sauf quand ils sont fermés ou déjà écarquillés.
  const cligne = t % 4300 < 400
  const brillent = !cligne && !a.sourit && !a.estSonne && a.yeux > 0.9 && a.yeux <= 1.25
  const reflets: Pixel[] = brillent ? [6.45, 12.45].map((ou): Pixel => [ou + a.rx, 7.2 + a.ry, 0.6, 0.75, BLANC]) : []
  const p = (t % 5200) / 2300
  const petitCoeur = COEURS.includes(pose) && p < 1 ? coeur(1.6 - 1.6 * p + 0.5 * onde(t, 1100), 4.6 - 5.4 * p, 2.3 * Math.min(1, 6 * p, 5 * (1 - p))) : []

  return [...colle(a, [...joues, ...sourire, ...reflets]), ...petitCoeur]
}

/** Doux : il encourage, il console, il remercie même les bugs. */
export const GENTIL: Caractere = { nom: 'Gentil', signe: '🥰', aide: 'Doux, il t’encourage et distribue des cœurs.', tempo: 0.95, bagou: 1, part: 0.9, allure, devant }
