import type { Allure, Pixel, Pose } from '../bot'
import type { Caractere } from '../temperaments'
import { bond, colle, NOIR, onde, pendant } from './outils'

/** Là où la vapeur lui sort des oreilles. */
const BOUT: readonly Pose[] = ['repos', 'recu', 'travail', 'attente', 'dodo', 'pique', 'vexe', 'tenu', 'neige']
/** Là où il serre les dents. */
const SERRE: readonly Pose[] = ['repos', 'recu', 'travail', 'attente', 'pique', 'tenu', 'vexe', 'secoue', 'course', 'neige', 'lance', 'fusee', 'eclair']

/** Là où la veine bat tout du long ; au repos et en attente, seulement quand il bout. */
const VEINE: readonly Pose[] = ['scene', 'pique', 'tenu', 'vexe']

/** Un jet de vapeur de temps en temps ; au travail, presque tout le temps. */
const pression = (pose: Pose, t: number) => (!BOUT.includes(pose) ? 0 : pose === 'travail' ? pendant(t % 2600, 300, 2100, 150) : pendant(t % 5200, 2600, 4200, 150))

function allure(pose: Pose, a: Allure, t: number): Partial<Allure> {
  const yeux = a.yeux < 0.3 ? a.yeux : a.yeux * 0.82

  if (pose === 'travail' || pose === 'attente' || pose === 'repos') {
    // Il bout : il tremble, et tape du pied quand il n'a rien à cogner.
    const p = pression(pose, t)
    const [p1, p2, p3, p4] = a.pattes

    return { yeux, dx: a.dx + 0.16 * p * onde(t, 80), haut: a.haut * (1 - 0.03 * p * bond(t, 90)), ...(pose === 'travail' ? { gauche: a.gauche * 1.25, droit: a.droit * 1.25 } : { pattes: [p1, p2, p3, Math.max(p4, 1.2 * p * bond(t, 190))] as const }) }
  }

  return { yeux }
}

function devant(pose: Pose, t: number, a: Allure, estPetit = false): Pixel[] {
  const x = a.rx
  const y = a.ry * 0.4
  // Le V de la colère, épais pour se voir de loin et par-dessus des lunettes.
  const sourcils: Pixel[] = [[4.9, 5.7], [6.7, 6.6]].flatMap(([px = 0, py = 0]): Pixel[] => [[px + x, py + y, 2.1, 1.1, NOIR], [17.9 - px + x, py + y, 2.1, 1.1, NOIR]])
  const serre = SERRE.includes(pose) && !estPetit && !a.sourit
  const dents: Pixel[] = serre ? [[7.6 + x * 0.6, 10.3, 4.8, 1.8, NOIR], ...[7.9, 9.4, 10.9].map((d): Pixel => [d + x * 0.6, 10.6, 1.2, 1.2, '#f6f1e6'])] : []
  const sourire: Pixel[] = !serre && a.sourit && !estPetit ? [[7.4 + x * 0.6, 10.5, 5.2, 0.6, NOIR], [7 + x * 0.6, 10, 0.6, 0.6, NOIR], [12.4 + x * 0.6, 10, 0.6, 0.6, NOIR], [8.6 + x * 0.6, 11, 0.8, 0.7, '#f6f1e6']] : []
  // Le rouge lui monte au front.
  const p = pression(pose, t)
  const front: Pixel[] = p > 0 ? [[4, 5, 12, 3, `rgba(214,20,30,${(0.28 * p).toFixed(2)})`]] : []

  // Une caresse, et sa rage fond.
  const joues: Pixel[] = pose === 'caresse' ? [[4.4, 9.9, 2.2, 1.4, '#ff6f93'], [13.4, 9.9, 2.2, 1.4, '#ff6f93']] : []

  return [...colle(a, [...front, ...joues, ...sourcils, ...dents, ...sourire]), ...veine(t, a, pose === 'attente' ? 17.4 : 2.9, a.estSonne ? 0 : VEINE.includes(pose) ? 1 : pose === 'repos' || pose === 'attente' ? p : 0), ...vapeur(t, a, p)]
}

/** La veine qui bat, à côté de sa tête, quand il est à bout. Au travail, la vapeur suffit. */
function veine(t: number, a: Allure, x: number, force: number): Pixel[] {
  if (force < 0.05) {
    return []
  }
  const s = force * (1 + 0.22 * Math.max(0, onde(t, 620)))
  const c = '#ff3344'
  const cx = x + a.dx
  const cy = 16 + (4.2 - 16) * a.haut + a.dy


  return ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).flatMap(([sx, sy]): Pixel[] => {
    const px = cx + sx * 0.3 * s
    const py = cy + sy * 0.3 * s
    const l = 1.15 * s
    const e = 0.5 * s

    return [[sx < 0 ? px - l : px, sy < 0 ? py - e : py, l, e, c], [sx < 0 ? px - e : px, sy < 0 ? py - l : py, e, l, c]]
  })
}

function vapeur(t: number, a: Allure, force: number): Pixel[] {
  return force === 0
    ? []
    : [0, 1].map((i): Pixel => {
        const p = ((t + i * 260) % 560) / 560
        const c = 1.1 + 1.6 * p

        return [(i % 2 === 0 ? 3.2 - 3.6 * p - c : 16.8 + 3.6 * p) + a.dx, 6.6 - 2.6 * p + a.dy, c, c * 0.8, `rgba(236,240,248,${(0.85 * force * (1 - p)).toFixed(2)})`]
      })
}

/** Il s'acharne contre le code et les bugs, en grognant. Jamais contre la personne. */
export const VIOLENT: Caractere = { nom: 'Violent', signe: '😈', aide: 'S’acharne sur les bugs en grognant. Jamais sur toi.', tempo: 1.35, bagou: 1.2, part: 0.9, allure, devant }
