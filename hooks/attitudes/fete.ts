// Il a fini : une fête par fois, d'un seul tour, qui se termine au repos.
import type { Variante } from '../attitudes'
import type { Allure, Pixel } from '../bot'
import { arc, BLANC, BOIS, bond, borner, coeur, dessin, etoile, gerbe, GRIS, main, monte, NOIR, onde, OR, pendant, pioche, placer, rond, ROUGE, trait, VERT, VIF, voile } from './outils'

const ROSE_COUPEE = dessin(['rr..', 'rrgg', 'rr..'], { r: ROUGE, g: VERT })
const COUPE = dessin(['o.ooooo.o', 'ooooooooo', 'o.ojooo.o', '.oojoooo.', '...ooo...', '....o....', '...ooo...', '..bbbbb..'], { o: OR, j: '#fff3c0', b: BOIS })

/** Où part chaque fusée du feu d'artifice, et où elle éclate. */
const FUSEES = [
  { quand: 200, x: 19, vers: 20.6, haut: -7, c: ['#ffc93c', '#ffe9a0'] },
  { quand: 1300, x: 2, vers: 2.6, haut: -6, c: ['#19c8ff', '#c9f2ff'] },
  { quand: 2300, x: 20.5, vers: 15, haut: -10, c: ['#e052d8', '#ffc4fb'] },
  { quand: 3100, x: 22, vers: 22.6, haut: -4.5, c: ['#35c46a', '#c4f5d5'] },
] as const

/** Un salto : il se ramasse, il tourne en l'air, il se reçoit. */
function salto(c: number, tours: number, hauteur: number, dure: number): Partial<Allure> {
  const p = borner((c - 260) / dure, 0, 1)
  const tasse = pendant(c, 0, 420, 200) + pendant(c, 200 + dure, 620 + dure, 200)

  return { dy: -hauteur * arc(p), ...(p > 0 && p < 1 && { tour: Math.floor(p * 4 * tours + 0.5) }), haut: 1 - 0.22 * tasse, large: 1 + 0.12 * tasse, gauche: p > 0 && p < 1 ? -0.5 : 0, droit: p > 0 && p < 1 ? -0.5 : 0 }
}

export const FETE: readonly Variante[] = [
  {
    // La révérence, deux fois, sous les roses.
    cle: 'fini-reverence',
    pose: 'fini',
    boucleMs: 5600,
    allure: (_, d) => {
      const salue = pendant(d, 500, 1900, 350) + pendant(d, 2700, 4000, 350)

      return { haut: 1 - 0.27 * salue, large: 1 + 0.07 * salue, ry: 1.3 * salue, droit: 2.6 * (1 - salue) * pendant(d, 100, 4700) - 2.2 * salue, gauche: -0.5 + 3 * salue, dx: 0.9 * salue, sourit: salue < 0.5, pattes: [0, 0, 0.8 * salue, 0] }
    },
    devant: (_, d) =>
      [0, 1, 2, 3, 4, 5].flatMap(i => {
        const p = borner((d - 700 - i * 480) / 800, 0, 1)
        const x = [-0.6, 19.4, 1.6, 21.6, 4.6, 17.4][i] ?? 0
        const fane = monte(d, 4700, 5500)

        return p <= 0 ? [] : placer(ROSE_COUPEE, x + (x > 10 ? 7 : -3) * (1 - p) * (x > 10 ? 1 : 0.2), 14.2 - 15 * (1 - p) - 2 * arc(p) + 1.6 * fane, 0.66 * (1 - fane), i % 2 === 0 ? undefined : 4)
      }),
  },
  {
    // La coupe, à bout de bras.
    cle: 'fini-coupe',
    pose: 'fini',
    boucleMs: 5600,
    allure: (_, d) => {
      const leve = pendant(d, 500, 4980, 400)

      return { droit: 3.9 * leve + 0.4 * onde(d - 500, 560) * leve, gauche: 1.6 * leve * bond(d - 500, 560), dy: -1.5 * bond(d - 500, 560) * leve, rx: 0.9 * leve, ry: -0.5 * leve, sourit: true, haut: 1 + 0.04 * leve }
    },
    devant: (_, d, a) => {
      const sort = pendant(d, 250, 5200, 400)
      const m = main(a, 'droit')
      const c = 0.92 * sort

      return [...placer(COUPE, m.x + 1.6 - 4.5 * c, m.y - 0.4 - 7.6 * c, c), ...(sort > 0.9 ? [...etoile(m.x - 2, m.y - 7, 2.2 * bond(d, 700), BLANC), ...etoile(m.x + 5.4, m.y - 4, 2 * bond(d + 350, 700), '#fff3c0')] : []), ...gerbe((d - 700) / 1500, 18, 1, 8, 8, VIF), ...gerbe((d - 2500) / 1500, 18, 1, 8, 8, VIF)]
    },
  },
  {
    // Un vrai petit feu d'artifice, et il saute à chaque fusée.
    cle: 'fini-artifice',
    pose: 'fini',
    boucleMs: 5800,
    allure: (_, d) => {
      const saute = FUSEES.reduce((n, f) => n + arc((d - f.quand - 560) / 480), 0)
      const regarde = FUSEES.find(f => d < f.quand + 1000)
      const la = pendant(d, 100, 4700)

      return { dy: -2.4 * saute, ry: -1 * la, rx: la * (regarde === undefined ? 0 : borner((regarde.vers - 10) / 8, -1, 1) * 1.3), yeux: 1 + 0.35 * la, gauche: 3 * saute + 0.5 * la, droit: 3 * saute + 0.5 * la, ...(d > 4500 && { sourit: true }) }
    },
    devant: (_, d) =>
      FUSEES.flatMap(({ quand, x, vers, haut, c }): Pixel[] => {
        const monteLa = (d - quand) / 560
        const p = (d - quand - 560) / 1300

        if (monteLa > 0 && monteLa < 1) {
          return [[x + (vers - x) * monteLa - 0.35, 15 + (haut - 15) * monteLa, 0.8, 1.7, c[0]], [x + (vers - x) * monteLa - 0.15, 16.8 + (haut - 15) * monteLa, 0.4, 2, 'rgba(255,230,170,0.6)']]
        }

        return p <= 0 || p >= 1
          ? []
          : [
              ...(p < 0.2 ? etoile(vers, haut, 5, BLANC) : []),
              ...Array.from({ length: 14 }, (_, i): Pixel => {
                const angle = (i / 14) * 2 * Math.PI
                const r = (i % 2 === 0 ? 5.6 : 3.4) * Math.sqrt(p)
                const t = 1 * (1 - p)

                return [vers + Math.cos(angle) * r - t / 2, haut + Math.sin(angle) * r + 3 * p * p - t / 2, t, t, c[i % 2] ?? BLANC]
              }),
            ]
      }),
  },
  {
    // Un salto, un double, et les bras en l'air.
    cle: 'fini-salto',
    pose: 'fini',
    boucleMs: 5600,
    allure: (_, d) =>
      d < 1700 ? salto(d, 1, 7, 900) : d < 3900 ? salto(d - 1700, 2, 10, 1400) : { sourit: true, gauche: 3.4 * pendant(d, 3900, 5400), droit: 3.4 * pendant(d, 3900, 5400), haut: 1 + 0.06 * pendant(d, 3900, 5400) },
    devant: (_, d) => {
      const recu = [1160, 3360].map(q => (d - q) / 520).find(p => p > 0 && p < 1)
      const gloire = pendant(d, 3950, 5300)

      return [...(recu === undefined ? [] : [-1, 1].map((sens): Pixel => [10 + sens * (6 + 4 * recu) - 0.9, 14.7 - recu, 1.8 * (1 - recu), 1.3 * (1 - recu), GRIS])), ...(gloire > 0 ? [[1, 2.6], [19, 2.6], [3.8, -1.6], [16.2, -1.6]].flatMap(([x, y], i) => etoile(x ?? 0, y ?? 0, 2.2 * gloire * (0.5 + 0.5 * bond(d + i * 200, 800)), pioche(VIF, i, OR))) : [])]
    },
  },
  {
    // La boule à facettes descend, et il danse.
    cle: 'fini-disco',
    pose: 'fini',
    boucleMs: 6000,
    allure: (_, d) => {
      const danse = pendant(d, 400, 5300, 400)
      const cote = borner(2.4 * onde(d, 1920), -1, 1)

      return { dx: 2.1 * onde(d, 1920) * danse, haut: 1 - 0.07 * bond(d, 480) * danse, gauche: danse * (1.5 + 2.7 * cote), droit: danse * (1.5 - 2.7 * cote), rx: -1.1 * danse * cote, pattes: [1.1 * bond(d, 960) * danse, 0, 0, 1.1 * bond(d + 480, 960) * danse], sourit: true }
    },
    derriere: (_, d) => {
      const la = pendant(d, 600, 5200, 400)

      return [0, 1, 2, 3].map((i): Pixel => [0.5 + ((i * 6 + d / 210) % 21), 15.1, 3.4 * la, 0.8, pioche(VIF, i, OR)])
    },
    devant: (_, d) => {
      const la = pendant(d, 100, 5700, 600)
      const y = -15 + 6 * la
      const tache = Math.floor(d / 340)

      return [
        [18.2, -16, 0.35, Math.max(0, y + 16), GRIS],
        ...rond(15.9, y, 5, '#aeb9cb'),
        ...[0, 1, 2, 3, 4, 5, 6].map((i): Pixel => [16.5 + ((i * 2 + tache) % 4) * 1.05, y + 0.7 + Math.floor(i / 2) * 1.1, 0.8, 0.8, (i + tache) % 3 === 0 ? BLANC : pioche(VIF, i + tache, OR)]),
        ...[0, 1, 2, 3, 4].map((i): Pixel => {
          const p = (d / 1500 + i / 5) % 1

          return [-0.6 + 23 * p, -4 + 6 * Math.abs(Math.sin(i * 2 + d / 900)), 1.1 * la, 1.1 * la, voile(255, 255, 255, 0.55 * arc(p))]
        }),
      ]
    },
  },
  {
    // Le calme coche sa liste, et hoche la tête. Ça suffit.
    cle: 'calme-liste',
    pose: 'fini',
    temperaments: ['calme'],
    poids: 2,
    boucleMs: 5200,
    allure: (_, d) => {
      const ecrit = pendant(d, 1000, 2300)
      const hoche = pendant(d, 2900, 4580)

      return { rx: 1.2 * pendant(d, 200, 2900), droit: 0.9 * pendant(d, 400, 4600) + 0.7 * ecrit * onde(d, 520), gauche: -0.5, dx: 0.7 * ecrit, yeux: 0.85, haut: 1 - 0.07 * bond(d - 2900, 560) * hoche, sourit: d > 2900 }
    },
    devant: (_, d, a) => {
      const la = pendant(d, 150, 4950, 350)
      const coche = monte(d, 1300, 2000)
      const m = main(a, 'droit')
      const y = 1.6 + 14 * (1 - la)

      return [
        [18.6, y, 7.4 * la, 9 * la, '#fff8ea'],
        [20.6, y - 0.6, 3.4 * la, 1.1, BOIS],
        ...(la < 0.9 ? [] : [0, 1, 2].flatMap((i): Pixel[] => [[21.6, y + 2.1 + i * 2.3, 3.4, 0.5, '#9aa4b5'], ...(i < 2 ? [...trait(19.3, y + 2.2 + i * 2.3, 19.9, y + 2.9 + i * 2.3, 0.5, VERT), ...trait(19.9, y + 2.9 + i * 2.3, 20.9, y + 1.5 + i * 2.3, 0.5, VERT)] : [])])),
        ...(coche > 0 && la > 0.9 ? [...trait(19.2, y + 6.5, 19.2 + 0.9 * Math.min(1, coche * 2), y + 6.5 + 1 * Math.min(1, coche * 2), 0.7, VERT), ...(coche > 0.5 ? trait(20.1, y + 7.5, 20.1 + 1.5 * (coche * 2 - 1), y + 7.5 - 2.3 * (coche * 2 - 1), 0.7, VERT) : [])] : []),
        ...(d > 600 && d < 2600 ? ([[m.x + 0.4, m.y - 2.2, 0.6, 2.4, '#4f8fe8'], [m.x + 0.4, m.y - 2.7, 0.6, 0.5, NOIR]] as Pixel[]) : []),
      ]
    },
  },
  {
    // Le rieur tourne sur la tête.
    cle: 'rieur-toupie',
    pose: 'fini',
    temperaments: ['rieur'],
    poids: 2,
    boucleMs: 5400,
    allure: (_, d) => {
      const tete = d > 620 && d < 3900
      const lance = monte(d, 700, 1700) * (1 - monte(d, 2700, 3500))

      return tete
        ? { tour: 2, large: 1 - 0.45 * lance * bond(d - 700, 560), rx: 1.8 * lance * onde(d - 700, 960), antenne: 0, gauche: 1.2, droit: 1.2, pattes: [0, 1.4 * lance * bond(d - 700, 560), 1.4 * lance * bond(d - 420, 560), 0], dx: 0.9 * onde(d, 1300) * lance }
        : d <= 620
          ? { dy: -3.4 * arc(d / 620), tour: Math.floor((d / 620) * 2 + 0.3), haut: 1 - 0.1 * pendant(d, 0, 400, 200) }
          : { dy: -3.4 * arc((d - 3900) / 500), tour: d < 4400 ? 2 + Math.floor(((d - 3900) / 500) * 2 + 0.3) : 0, sourit: d > 4300, gauche: 2.8 * pendant(d, 4300, 5300), droit: -0.5 }
    },
    devant: (_, d, a) => {
      const lance = pendant(d, 900, 3600)

      return [
        ...[0, 1, 2].map((i): Pixel => [10 + a.dx - (7 - i * 1.6), 15.4 - i * 0.5, (14 - i * 3.2) * lance, 0.35, voile(235, 240, 248, 0.6 * bond(d + i * 160, 480))]),
        ...[0, 1, 2, 3].flatMap((i): Pixel[] => {
          const p = ((d + i * 430) % 1720) / 1720
          const x = 10 + (i % 2 === 0 ? -1 : 1) * (7.4 + 3.4 * p)
          const c = pioche(VIF, i, OR)

          return lance < 0.3 || x < -1 ? [] : [[x, 7 - 9 * p, 1.1 * (1 - p), 0.9 * (1 - p), c], [x + 0.8 * (1 - p), 5.3 - 9 * p, 0.4, 2.2 * (1 - p), c]]
        }),
      ]
    },
  },
  {
    // Le gentil gonfle un cœur, qui éclate en petits cœurs.
    cle: 'gentil-coeur',
    pose: 'fini',
    temperaments: ['gentil'],
    poids: 2,
    boucleMs: 5400,
    allure: (_, d) => {
      const gonfle = pendant(d, 300, 3100, 400)
      const ouvre = pendant(d, 3100, 4900, 400)

      return { sourit: d > 700, droit: 2.7 * gonfle + 3 * ouvre, gauche: 2.7 * gonfle + 3 * ouvre, haut: 1 + 0.05 * bond(d - 300, 700) * gonfle, dy: -1.6 * bond(d - 3100, 600) * ouvre, dx: 0.8 * onde(d - 3100, 1200) * ouvre }
    },
    devant: (_, d) => {
      const c = 1.5 + 6.5 * monte(d, 300, 2800) + 0.5 * onde(d, 700)
      const p = (d - 3100) / 1900

      return d < 3100
        ? [...coeur(10, -1.6 - c * 0.8, c * Math.min(1, d / 400), '#ff5f86'), [10 - c * 0.3, -1.3 - c * 0.7, c * 0.16, c * 0.16, '#ffd0dc']]
        : p < 1
          ? [0, 1, 2, 3, 4].flatMap(i => {
              const angle = (i / 5) * 2 * Math.PI

              return coeur(10.5 + Math.cos(angle) * 9.5 * Math.sqrt(p), -4 + Math.sin(angle) * 6 * Math.sqrt(p) + 5 * p * p, 2.6 * (1 - p), i % 2 === 0 ? '#ff5f86' : '#ff9ab5')
            })
          : []
    },
  },
  {
    // Le violent sonne le gong, et vibre avec.
    cle: 'violent-gong',
    pose: 'fini',
    temperaments: ['violent'],
    poids: 2,
    boucleMs: 5600,
    allure: (_, d) => {
      const arme = pendant(d, 400, 1500, 300)
      const vibre = d > 1550 ? Math.exp(-(d - 1550) / 1100) : 0

      return { droit: 4.6 * arme - 0.2 * monte(d, 1380, 1560) * (1 - monte(d, 2400, 2800)), dx: -1.3 * arme + 1.2 * pendant(d, 1350, 2400, 210) + 0.9 * vibre * onde(d - 1550, 440), rx: d < 1600 ? 1.2 : 0, large: 1 + 0.06 * vibre * onde(d - 1550, 520), haut: 1 - 0.05 * vibre * onde(d - 1550, 600), yeux: 1 + 0.5 * vibre, sourit: d > 3600, gauche: 1.8 * vibre * onde(d - 1550, 480) }
    },
    devant: (_, d, a) => {
      const la = pendant(d, 50, 5300, 320)
      const vibre = d > 1550 ? Math.exp(-(d - 1550) / 1100) : 0
      const x = 23 + 0.5 * vibre * onde(d - 1550, 440)
      const m = main(a, 'droit')
      const arme = pendant(d, 400, 1500, 300)
      const tape = pendant(d, 250, 2500)
      const tete = { x: m.x + 2.6 - 2.2 * arme, y: m.y - 0.6 - 3.2 * arme }

      return [
        ...[0, 1].flatMap((i): Pixel[] => {
          const p = (d - 1560 - i * 320) / 1100

          return p <= 0 || p >= 1 ? [] : [[x - 5 - 7 * p, 8 - 4 * p, 0.6, 8 * p + 1, voile(255, 214, 90, 0.8 * (1 - p))], [x + 3.6 + 3 * p, 8 - 4 * p, 0.6, 8 * p + 1, voile(255, 214, 90, 0.8 * (1 - p))]]
        }),
        [18.8, 2.2 + 14 * (1 - la), 8.4, 0.8, ROUGE],
        [18.8, 2.2 + 14 * (1 - la), 0.8, 13.8 * la, ROUGE],
        [26.4, 2.2 + 14 * (1 - la), 0.8, 13.8 * la, ROUGE],
        ...rond(x - 2.9 * la, 5.2 + 10 * (1 - la), 5.8 * la, '#d9a032'),
        ...rond(x - 1.2 * la, 6.9 + 9 * (1 - la), 2.4 * la, '#ffd870'),
        ...(tape > 0.05 ? [...trait(m.x, m.y, m.x + (tete.x - m.x) * tape, m.y + (tete.y - m.y) * tape, 0.6, BOIS), ...rond(tete.x - 1.1 * tape, tete.y - 1.1 * tape, 2.2 * tape, '#fff3e0')] : []),
        ...(d > 1540 && d < 1900 ? etoile(20.4, 8.2, 4.4, '#fff3c0') : []),
      ]
    },
  },
]
