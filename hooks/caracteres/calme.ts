import type { Allure, Pixel, Pose } from '../bot'
import type { Caractere } from '../temperaments'
import { colle, NOIR, onde, pendant } from './outils'

const OR = '#f0cf6b'
/** Là où il met son monocle : dès qu'il y a quelque chose à examiner. */
const EXAMINE: readonly Pose[] = ['recu', 'travail', 'lecture', 'attente', 'scene', 'pique']
/** Là où il garde sa dignité : des gestes deux fois plus petits. */
const RETENU: readonly Pose[] = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'pique', 'tenu', 'lance', 'secoue', 'course', 'blague', 'vexe']

/** Au repos, il médite un moment au-dessus de la barre. */
const plane = (pose: Pose, t: number) => (pose === 'repos' ? pendant(t % 15_000, 2500, 12_500, 1400) : 0)

function allure(pose: Pose, a: Allure, t: number): Partial<Allure> {
  // Les paupières à moitié baissées, même surpris.
  const yeux = a.yeux < 0.3 ? a.yeux : 0.56 + 0.35 * (a.yeux - 1)
  const face = { yeux, sourit: a.sourit && (pose === 'caresse' || pose === 'scene') }

  if (!RETENU.includes(pose)) {
    return face
  }
  const p = plane(pose, t)
  const moitie = (v: number) => v * 0.5 * (1 - p)
  const [p1, p2, p3, p4] = a.pattes

  return {
    ...face,
    rx: a.rx * 0.7,
    dx: moitie(a.dx),
    dy: moitie(a.dy) - p * (1.7 + 0.5 * onde(t, 5000)),
    haut: 1 + (a.haut - 1) * 0.6,
    large: 1 + (a.large - 1) * 0.6,
    gauche: moitie(a.gauche) - 1.1 * p,
    droit: moitie(a.droit) - 1.1 * p,
    pattes: [p1 * 0.5 + 1.7 * p, p2 * 0.5 + 1.1 * p, p3 * 0.5 + 1.1 * p, p4 * 0.5 + 1.7 * p],
  }
}

function devant(pose: Pose, _: number, a: Allure): Pixel[] {
  const x = a.rx
  const y = a.ry
  const fermes = a.yeux < 0.3 || a.sourit || a.estSonne
  // Des sourcils plats, et la paupière qui tombe sur l'œil.
  const sourcils: Pixel[] = [[5.5 + x * 0.6, 5.9 + y * 0.3, 3, 0.55, NOIR], [11.5 + x * 0.6, 5.9 + y * 0.3, 3, 0.55, NOIR]]
  const paupieres: Pixel[] = fermes ? [] : [[5.8 + x, 7.3 + y, 2.4, 0.5, NOIR], [11.8 + x, 7.3 + y, 2.4, 0.5, NOIR]]
  const m = x * 0.7
  const monocle: Pixel[] = EXAMINE.includes(pose)
    ? [
        [11.3 + m, 6.5, 3.4, 0.5, OR],
        [11.3 + m, 10, 3.4, 0.5, OR],
        [10.8 + m, 6.9, 0.5, 3.2, OR],
        [14.7 + m, 6.9, 0.5, 3.2, OR],
        // Sa chaînette.
        [15.1 + m, 10.1, 0.4, 2.3, OR],
      ]
    : []

  return colle(a, [...sourcils, ...paupieres, ...monocle])
}

/** L'ombre sous lui quand il plane, et deux ronds de sérénité. */
function derriere(pose: Pose, t: number): Pixel[] {
  const p = plane(pose, t)

  if (p === 0) {
    return []
  }
  const c = 0.5 + 0.5 * onde(t, 5000)

  return [
    [5.5 + 0.4 * c, 15.5, 9 - 0.8 * c, 0.5, `rgba(10,14,24,${(0.3 * p).toFixed(2)})`],
    ...([[1.6, 4.4, 16.8, 7.6], [3.4, 2.6, 13.2, 11.2]] as const).map(([x, y, l, h]): Pixel => [x - c, y - c - 1, l + 2 * c, h + 2 * c, `rgba(150,205,255,${((0.05 + 0.05 * c) * p).toFixed(3)})`]),
  ]
}

/** Posé, très sérieux. Il parle peu, et ne s'étonne de rien. */
export const CALME: Caractere = { nom: 'Calme', signe: '🧐', aide: 'Posé, très sérieux, parle peu.', tempo: 0.65, bagou: 0.5, part: 0.9, allure, devant, derriere }
