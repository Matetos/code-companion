import type { Allure, Pixel, Pose } from '../bot'
import type { Caractere } from '../temperaments'
import { bond, colle, ecrire, NOIR, onde, pendant } from './outils'

/** Là où un rire peut lui échapper. */
const POUFFE: readonly Pose[] = ['repos', 'travail', 'attente', 'fini']
/** Là où il rit tout le temps, et là où il tire la langue. */
const HILARE: readonly Pose[] = ['caresse', 'lance', 'bonds', 'skate', 'plafond']
const LANGUE: readonly Pose[] = ['pique', 'vexe', 'tenu', 'eclair']

/** Son pouffement, de temps en temps : 0 le reste du temps. */
const pouffe = (pose: Pose, t: number) => (HILARE.includes(pose) ? 1 : POUFFE.includes(pose) ? pendant(t % 7400, 4700, 6500, 160) : 0)

function allure(pose: Pose, a: Allure, t: number): Partial<Allure> {
  const p = pouffe(pose, t)

  if (p === 0 || a.estSonne) {
    // Le regard en coin : il prépare quelque chose.
    return pose === 'repos' || pose === 'attente' ? { rx: a.rx + 0.5, ry: a.ry + 0.2 } : {}
  }

  return { sourit: a.sourit || p > 0.5, haut: a.haut * (1 - 0.07 * p * bond(t, 130)), dx: a.dx + 0.22 * p * onde(t, 120), ...(POUFFE.includes(pose) && { gauche: a.gauche - 0.6 * p, droit: a.droit - 0.6 * p }) }
}

function devant(pose: Pose, t: number, a: Allure, estPetit = false): Pixel[] {
  const x = a.rx * 0.7
  const p = pouffe(pose, t)
  const rit = p > 0.5 || a.sourit
  // Un sourcil plat, l'autre qui se lève : il n'y croit pas une seconde.
  const leve = rit ? 0 : 0.5 + 0.25 * onde(t, 2600)
  const sourcils: Pixel[] = [[5.6 + x, 6.1, 2.7, 0.6, NOIR], [11.5 + x, 5.8 - leve, 1.6, 0.6, NOIR], [12.9 + x, 5.3 - leve, 1.6, 0.6, NOIR]]
  const bouche: Pixel[] = estPetit
    ? []
    : rit
      ? [[7.9 + x, 10.3, 4.4, 0.6, NOIR], [8.3 + x, 10.8, 3.6, 0.5 + 0.9 * bond(t, 130), NOIR], [9 + x, 11.1 + 0.5 * bond(t, 130), 2.2, 0.5, '#ff6f91']]
      : // Le sourire en coin.
        [[7.8 + x, 11.1, 3.3, 0.6, NOIR], [10.9 + x, 10.7, 0.9, 0.7, NOIR], [11.6 + x, 10.2, 0.6, 0.7, NOIR]]
  const langue: Pixel[] = !estPetit && !rit && LANGUE.includes(pose) ? [[8.5 + x, 11.6, 1.8, 1.3 + 0.3 * bond(t, 300), '#ff6f91'], [9.3 + x, 11.6, 0.3, 0.9, '#d94a70']] : []
  // Les larmes lui montent aux yeux.
  const larmes: Pixel[] = p > 0.5 ? [0, 1].map((i): Pixel => [i === 0 ? 3.1 - 1.2 * bond(t, 260) : 16.2 + 1.2 * bond(t, 260), 7.4 + 1.4 * bond(t, 260), 0.7, 0.9, '#8fdcff']) : []
  const ha = p > 0.6 && !HILARE.includes(pose) ? rires(t) : []

  return [...colle(a, [...sourcils, ...bouche, ...langue, ...larmes]), ...ha]
}

/** Deux petits « HA » qui s'envolent. */
export const rires = (t: number, x = 16.8, y = 2.4): Pixel[] =>
  [0, 1].flatMap(i => {
    const p = ((t + i * 450) % 900) / 900

    return ecrire('HA', x + 1.5 * i + 1.8 * p, y - 3.4 * p - i, 0.42 + 0.1 * i, `rgba(255,236,170,${(0.95 * (1 - p * p)).toFixed(2)})`)
  })

/** Taquin et moqueur, mais jamais blessant. */
export const RIEUR: Caractere = { nom: 'Rieur', signe: '😜', aide: 'Taquin et moqueur, il pouffe tout seul.', tempo: 1.15, bagou: 1.4, part: 0.9, allure, devant }
