// Au travail, selon l'effort demandé : de la chaise longue à la tornade. Au maximum, le feu et la colère s'ajoutent tout seuls.
import type { Variante } from '../attitudes'
import type { Allure, Pixel } from '../bot'
import { ACIER, BLANC, BOIS, bond, fenetre, FONTE, fumee, gerbe, GRIS, main, marche, onde, OR, ORANGE, pioche, rond, ROUGE, trait, VIF, voile } from './outils'

/** Les fenêtres en orbite autour de lui ; celles du fond passent derrière. */
const orbite = (t: number, a: Allure, estDevant: boolean): Pixel[] =>
  [0, 1, 2, 3, 4].flatMap((i): Pixel[] => {
    const angle = t / 520 + (i * 2 * Math.PI) / 5
    const fond = Math.sin(angle)
    const c = 0.95 + 0.3 * fond

    return fond >= 0 === estDevant ? fenetre(10.2 + 9.4 * Math.cos(angle) - 1.7 * c, 7.2 + a.dy + 3.4 * fond - 1.2 * c, pioche(VIF, i, OR), 3.4 * c, 2.8 * c).slice(0, 3) : []
  })

/** Un éclair qui change de forme sans arrêt. */
const eclair = (t: number, x: number, y: number, sens: number): Pixel[] => {
  const k = Math.floor(t / 360)
  const points = [0, 1, 2].map(i => ({ x: x + sens * ((i * 1.1 + ((k * 7 + i * 5) % 4) * 0.5) % 3.4), y: y - i * 2.9 }))

  return k % 3 === 0 ? [] : points.slice(1).flatMap((p, i) => trait(points[i]?.x ?? x, points[i]?.y ?? y, p.x, p.y, 0.7, k % 2 === 0 ? BLANC : '#9fe0ff'))
}

const ECRANS = [
  { x: -1.2, y: -5.2, c: '#19c8ff' },
  { x: 6.9, y: -8, c: '#e052d8' },
  { x: 15, y: -5.2, c: OR },
] as const

const COUP_MS = 660
/** Un marteau de forge dans chaque main, l'un après l'autre. */
const frappe = (t: number) => ({ gauche: bond(t, COUP_MS * 2), droit: bond(t + COUP_MS, COUP_MS * 2) })

export const EFFORTS: readonly Variante[] = [
  {
    // Effort tranquille : dans sa bouée canard, un verre à la main, et le clavier qui flotte.
    cle: 'faible-bouee',
    pose: 'travail',
    efforts: ['low'],
    allure: t => {
      const boit = Math.max(0, onde(t, 5200)) ** 2

      return { dy: 0.5 * onde(t, 2600), dx: 0.5 * onde(t, 5200), gauche: 0.4 + 1.1 * boit, droit: -0.9 - 0.7 * bond(t, 520), rx: 0.7 - 1.3 * boit, ry: 0.2, haut: 1 + 0.01 * onde(t, 1300) }
    },
    derriere: (t, _, a) => [
      [21.9, -3, 0.6, 17, '#efe9dc'],
      ...[0, 1, 2, 3, 4].map((i): Pixel => [16.7 + i * 2.2, -3.6, 2.2, 1.7, i % 2 === 0 ? ROUGE : BLANC]),
      ...[1, 2, 3].map((i): Pixel => [16.7 + i * 2.2, -4.9, 2.2, 1.3, i % 2 === 0 ? ROUGE : BLANC]),
      [1.6 + a.dx, 10.3 + a.dy, 16.8, 2, '#e0a92a'],
      ...[0, 1, 2].map((i): Pixel => [-1.2 + i * 8 + 0.6 * onde(t + i * 500, 2300), 13, 7, 1, 'rgba(90,170,235,0.5)']),
    ],
    devant: (t, _, a) => {
      const m = main(a, 'gauche')
      const y = 11.4 + a.dy
      const x = a.dx

      return [
        // La bouée, et sa tête de canard.
        [1 + x, y, 18, 2.9, OR],
        [1.8 + x, y + 0.4, 16.4, 0.6, '#ffe28a'],
        ...rond(17 + x, y - 4, 4, OR),
        [20.6 + x, y - 2.3, 2, 1.1, ORANGE],
        [19 + x, y - 3, 0.8, 0.9, '#1a1210'],
        // L'eau passe devant.
        [-1.3, 13.9, 26, 2.1, '#3f8fdc'],
        ...[0, 1, 2, 3].map((i): Pixel => [-0.6 + i * 6.4 + 0.7 * onde(t + i * 400, 2300), 13.6, 3.8, 0.6, '#7fd4ff']),
        ...[0, 1, 2].map((i): Pixel => [1.6 + i * 8 - 0.7 * onde(t + i * 300, 2900), 14.9, 2.6, 0.35, '#a9dcff']),
        // Le verre.
        [m.x - 2.5, m.y - 2.7, 2.6, 3.2, '#ffe3b8'],
        [m.x - 2.5, m.y - 1.9, 2.6, 2.4, ORANGE],
        [m.x - 0.8, m.y - 4.4, 0.4, 2.6, ROUGE],
      ]
    },
  },
  {
    // Trois écrans à la fois, et il tape dans l'air.
    cle: 'fort-ecrans',
    pose: 'travail',
    efforts: ['high', 'xhigh'],
    allure: t => {
      const ou = Math.floor(t / 1100) % 4

      return { rx: [-1.4, 0, 1.4, 0][ou] ?? 0, ry: -0.9, gauche: 2.6 + 1.3 * onde(t, 600), droit: 2.6 - 1.3 * onde(t, 600), haut: 1 + 0.03 * bond(t, 600), dx: 0.3 * onde(t, 4400), pattes: marche(t, 860, 0.6) }
    },
    devant: t => {
      const ou = [0, 1, 2, 1][Math.floor(t / 1100) % 4] ?? 0

      return ECRANS.flatMap(({ x, y, c }, i): Pixel[] => {
        const haut = y + 0.2 * onde(t + i * 700, 1900)
        const contenu: Pixel[] =
          i === 0
            ? [0, 1, 2].map(k => [x + 0.7, haut + 0.8 + k * 1.05, 1.4 + ((Math.floor(t / 300) + k * 3) % 5) * 0.65, 0.5, k === 1 ? '#7de0a0' : GRIS])
            : i === 1
              ? [0, 1, 2, 3].map(k => [x + 0.9 + k * 1.15, haut + 3.5 - 2.4 * bond(t + k * 400, 1300), 0.8, 2.4 * bond(t + k * 400, 1300) + 0.1, c])
              : [[x + 0.7, haut + 1.6, 4.6, 0.9, '#39465a'], [x + 0.7, haut + 1.6, 4.6 * ((t % 2400) / 2400), 0.9, c]]

        return [[x - 0.35, haut - 0.35, 6.7, 4.7, i === ou ? c : '#4b5462'], [x, haut, 6, 4, '#12202b'], ...contenu]
      })
    },
  },
  {
    // À fond : il lévite, et tout tourne autour de lui.
    cle: 'max-orbite',
    pose: 'travail',
    efforts: ['max'],
    allure: t => ({ dy: -3.6 + 0.7 * onde(t, 1500), yeux: 1.2, gauche: 4 + 0.7 * onde(t, 720), droit: 4 - 0.7 * onde(t, 720), haut: 1.05 + 0.03 * bond(t, 720), pattes: [0.6 + 0.5 * onde(t, 900), 1.2, 1.2, 0.6 - 0.5 * onde(t, 900)] }),
    derriere: (t, _, a) => [[5 - a.dy * 0.3, 15.5, 10 + a.dy * 0.6, 0.5, 'rgba(0,0,0,0.3)'], ...orbite(t, a, false)],
    devant: (t, _, a) => [...orbite(t, a, true), ...eclair(t, main(a, 'gauche').x - 0.6, main(a, 'gauche').y - 1, -1), ...eclair(t + 240, main(a, 'droit').x + 0.6, main(a, 'droit').y - 1, 1)],
  },
  {
    // À fond : il tourne si vite qu'il en fait une tornade.
    cle: 'max-tornade',
    pose: 'travail',
    efforts: ['max'],
    allure: t => ({ dx: 1 + 2.4 * onde(t, 2600), dy: -3.2 + 0.5 * onde(t, 700), large: 0.72 + 0.3 * bond(t, 660), yeux: 1.2, rx: 2.2 * Math.cos((t / 660) * Math.PI), gauche: 1.6 + 0.8 * onde(t, 660), droit: 1.6 - 0.8 * onde(t, 660), pattes: [2.6, 2.6, 2.6, 2.6] }),
    devant: (t, _, a) => {
      const page = (i: number): Pixel => {
        const angle = t / 210 + i * 1.26
        const y = 13.4 - i * 2.3

        return [10 + a.dx + (4.6 + i * 1.3) * Math.cos(angle) - 0.8, y + Math.sin(angle), 1.3 + 0.9 * Math.abs(Math.sin(angle)), 1.6, i % 2 === 0 ? BLANC : pioche(VIF, i, OR)]
      }

      return [
        ...[0, 1, 2, 3, 4, 5].map((i): Pixel => {
          const l = 3.4 + i * 2.5

          return [10 + a.dx * (0.4 + i * 0.12) - l / 2 + (0.5 + i * 0.16) * onde(t + i * 170, 800), 15 - i * 1.15, l, 0.95, i % 2 === 0 ? voile(226, 232, 242, 0.85) : voile(170, 184, 206, 0.75)]
        }),
        ...[0, 1, 2, 3, 4, 5].map(page),
        ...[0, 1, 2].map((i): Pixel => [4 + a.dx + i * 5.2 + 1.5 * onde(t + i * 260, 800), 15.2, 1.7, 0.8, fumee(0.5)]),
      ]
    },
  },
  {
    // À fond : il forge ses fenêtres à deux marteaux.
    cle: 'max-forge',
    pose: 'travail',
    efforts: ['max'],
    allure: t => {
      const f = frappe(t)

      return { dy: -2, yeux: 1.1, ry: 0.4, rx: 0.7 * onde(t, COUP_MS * 2), gauche: -1.4 + 5.6 * f.gauche, droit: -1.4 + 5.6 * f.droit, haut: 1.02 + 0.05 * bond(t, COUP_MS), large: 1.03 - 0.03 * bond(t, COUP_MS) }
    },
    devant: (t, _, a) => {
      const f = frappe(t)
      const choc = (t % COUP_MS) / COUP_MS
      const marteau = (cote: 'gauche' | 'droit'): Pixel[] => {
        const m = main(a, cote)
        const sens = cote === 'gauche' ? 1 : -1
        const leve = f[cote]
        const tete = { x: m.x + sens * (2.8 - 2.6 * leve), y: m.y + 1 - 4.4 * leve }

        return [...trait(m.x, m.y, tete.x, tete.y, 0.7, BOIS), [tete.x - 1.5, tete.y - 1.1, 3, 2, GRIS], [tete.x - 1.5, tete.y - 1.1, 3, 0.6, BLANC]]
      }

      return [
        [4, 12.3, 12, 1.5, ACIER],
        [2.2, 12.3, 1.9, 0.8, ACIER],
        [7.2, 13.8, 5.6, 1, FONTE],
        [5.6, 14.8, 8.8, 1.2, ACIER],
        [6.4, 11.1, 7.2, 1.3, choc < 0.4 ? '#fff3c0' : '#ffb02e'],
        [6.4, 11.1, 7.2, 0.45, '#ffe98a'],
        ...marteau('gauche'),
        ...marteau('droit'),
        ...gerbe(choc, 10 + 1.6 * onde(t, COUP_MS * 4), 11.6, 7, 9, ['#ffe680', BLANC, ORANGE], 1.1),
      ]
    },
  },
]
