import type { Allure, Pixel } from '../bot'
import { ECHELLE } from '../famille'
import { avance, BLANC, bond, coeur, colle, etoile, grossir, onde, pendant, suite } from './outils'
import { auPas, mainDroite, milieu, PRES, recu, type Scene } from './scene'

const temperaments = ['gentil'] as const
const ROUGE = '#ff5c80'

/** Ses joues à lui aussi deviennent roses. Dans la grille du petit. */
const joues = (a: Allure, force = 1): Pixel[] => (force <= 0 ? [] : colle(a, [[3.9, 9.8, 2.8, 2, `rgba(255,140,175,${force.toFixed(2)})`], [13.3, 9.8, 2.8, 2, `rgba(255,140,175,${force.toFixed(2)})`]]))
/** Des cœurs qui montent de là. */
const envolee = (t: number, x: number, y: number, de: number, a: number, n = 5): Pixel[] =>
  Array.from({ length: n }, (_, i) => {
    const p = avance(t, de + i * 190, Math.min(a, de + i * 190 + 1300))

    return p <= 0 || p >= 1 ? [] : coeur(x + (i - (n - 1) / 2) * 2.2 + 0.8 * onde(t + i * 400, 900), y - 9 * p, 2.3 * Math.min(1, 5 * p, 4 * (1 - p)), i % 2 === 0 ? ROUGE : '#ff9ab3')
  }).flat()

const calin: Scene = {
  cle: 'calin',
  temperaments,
  vient: true,
  dureeMs: 4000,
  grand: {
    allure: t => {
      const serre = pendant(t, 1550, 3050, 180)

      return { dx: suite(t, [900, 0], [1500, 3.4], [3050, 3.4], [3700, 0]), gauche: suite(t, [500, 0], [900, 2.2], [1350, 2.2], [1600, -0.4], [3050, -0.4], [3400, 0]), droit: suite(t, [500, 0], [900, 2.2], [1350, 2.2], [1600, -1], [3050, -1], [3400, 0]) + 2 * pendant(t, 3250, 3900, 180), sourit: t > 1450 && t < 3800, rx: 1.1 * pendant(t, 300, 3800, 250), large: 1 - 0.03 * serre * bond(t, 520), haut: 1 + 0.03 * serre * bond(t, 520) }
    },
  },
  petit: {
    allure: t => {
      const serre = pendant(t, 1550, 3050, 180)

      return { dx: suite(t, [1150, 0], [1550, -7.5], [3050, -7.5], [3450, 0]), dy: -5 * Math.sin(Math.PI * avance(t, 1150, 1600)) - 3 * serre, sourit: t > 900, rx: -1.2, gauche: suite(t, [1100, 0], [1500, 1.8], [3050, 1.8], [3400, 0]), droit: 2.4 * pendant(t, 3350, 3950, 150), haut: 1 - 0.06 * serre * bond(t, 520), large: 1 + 0.05 * serre * bond(t, 520), pattes: [1.4 * serre, 1 * serre, 1 * serre, 1.4 * serre] }
    },
    devant: (t, a) => joues(a, pendant(t, 1500, 4000, 300)),
    emporte: (_, a) => joues(a),
  },
  vole: t => envolee(t, PRES - 1, 8, 1600, 3600, 6),
  sons: [{ t: 1550, son: 'caresse' }, { t: 3050, son: 'petit-blague' }],
}

const CROQUES = [1750, 2050, 2350] as const
/** Le baluchon sur l'épaule : un bâton en escalier et un tissu à pois. Dans la grille du petit. */
const baluchon = (x: number, y: number): Pixel[] => [
  ...[0, 1, 2, 3, 4].map((i): Pixel => [x + i * 1.5, y - i * 1.5, 1.9, 1.8, '#a5673f']),
  [x + 5.4, y - 11, 7, 6, '#e5484d'],
  [x + 6.6, y - 12, 4.6, 1.4, '#e5484d'],
  [x + 7.6, y - 5.4, 2.4, 1.2, '#b8323a'],
  [x + 6.4, y - 9.8, 1.3, 1.3, BLANC],
  [x + 9.6, y - 9, 1.3, 1.3, BLANC],
  [x + 7.8, y - 7.4, 1.3, 1.3, BLANC],
]
const surLEpaule = (a: Allure, s = 1): Pixel[] => grossir(baluchon(13.5 + a.dx, 9.5 + a.dy), s, 13.5 + a.dx, 9.5 + a.dy)
const gouter: Scene = {
  cle: 'gouter',
  temperaments,
  vient: true,
  dureeMs: 4700,
  grand: {
    allure: t => ({
      dx: suite(t, [850, 0], [1350, 2.6], [2500, 1.6], [3000, 3], [3500, 0]),
      droit: suite(t, [800, 0], [1100, 0.4], [1500, -1.8], [1900, 0], [2600, 0.5], [3000, -0.8], [3400, 0]) + pendant(t, 3550, 4500, 180) * (2.6 + onde(t, 340)),
      rx: 1.1 * pendant(t, 300, 4500, 250),
      ry: 0.5 * pendant(t, 1400, 3200, 250),
      sourit: (t > 1900 && t < 2600) || (t > 3300 && t < 4500),
    }),
    devant: (t, a) => {
      const { x, y } = mainDroite(a)

      return [
        ...(t < 1550 ? grossir(biscuit(x + 1.4, y, 3), suite(t, [800, 0], [1050, 1]), x, y) : []),
        ...(t > 2500 && t < 3100 ? grossir(baluchon(x - 0.5, y + 0.5), 0.5 * suite(t, [2500, 0], [2750, 1]), x, y) : []),
      ]
    },
  },
  petit: {
    allure: t => ({ rx: t < 3100 ? -1.1 : 0, yeux: t < 1550 ? 1.5 : 1.15, sourit: t > 1650, gauche: suite(t, [1300, 0], [1500, 1.8], [2450, 1.4], [2600, 0]), droit: suite(t, [2900, 0], [3150, 0.9]) * (1 - avance(t, 4500, 4700)), haut: 1 - 0.07 * pendant(t, 1600, 2500, 60) * bond(t, 150) + 0.06 * pendant(t, 3200, 4500, 150), dy: t > 3300 && t < 4200 ? -1.6 * bond(t - 3300, 300) : 0 }),
    devant: (t, a, r) => {
      const bouchees = CROQUES.filter(c => t > c).length

      return [...joues(a, pendant(t, 1700, 4700, 250)), ...(t >= 1550 && bouchees < 3 ? biscuit(4.4 + a.dx, 9.6 - 0.5 * a.gauche, (6.4 - 1.7 * bouchees) / r) : []), ...(t >= 3100 ? surLEpaule(a, recu(t, 3100, r)) : [])]
    },
    emporte: (_, a) => [...joues(a), ...surLEpaule(a)],
  },
  entre: t => {
    const miettes = CROQUES.flatMap((c, k) =>
      [0, 1].flatMap((i): Pixel[] => {
        const p = avance(t, c, c + 450)

        return p <= 0 || p >= 1 ? [] : [[PRES + 1.6 + i * 1.5 + (k - 1) * p, 12.4 + 3.2 * p * p, 0.55, 0.55, '#b87a3d']]
      }),
    )

    return [...miettes, ...envolee(t, PRES + 1, 8.5, 3250, 4600, 3)]
  },
  sons: [...CROQUES.map(t => ({ t, son: 'miam' })), { t: 3150, son: 'point' }],
}
/** Un biscuit rond aux pépites, de largeur `c`. */
function biscuit(x: number, y: number, c: number): Pixel[] {
  return [[x - c / 2, y - c * 0.35, c, c * 0.7, '#c98a4b'], [x - c * 0.35, y - c / 2, c * 0.7, c, '#c98a4b'], [x - c * 0.22, y - c * 0.22, c * 0.17, c * 0.17, '#5b3420'], [x + c * 0.1, y - c * 0.05, c * 0.17, c * 0.17, '#5b3420'], [x - c * 0.1, y + c * 0.18, c * 0.17, c * 0.17, '#5b3420']]
}

const ACCROCHE = 1300
const PARTI = 4000
/** Où en est l'envol : hauteur, balancement et taille, pour le petit comme pour son ballon. */
const envol = (t: number) => {
  const p = avance(t, 1550, PARTI)

  return { p, haut: 46 * p ** 1.5, dx: 3.4 * onde(t - 1550, 2200) * Math.min(1, 3 * p), s: 1 - 0.9 * p ** 1.6 }
}
const ballonCoeur: Scene = {
  cle: 'ballon-coeur',
  temperaments,
  dureeMs: 4500,
  grand: {
    allure: t => ({ droit: suite(t, [150, 0], [450, 2.6], [800, 2.6], [1200, 0]) + pendant(t, 1900, 4200, 220) * (2.6 + 1.1 * onde(t, 480)), rx: 1 * pendant(t, 100, 4300, 250), ry: -1.1 * pendant(t, 1700, 4200, 500), sourit: t > 1400 && t < 2600, yeux: 1 + 0.2 * pendant(t, 2600, 4200, 200) }),
    // Une petite larme, quand même.
    devant: (t, a) => (t > 2700 && t < 4100 ? [[14.3 + a.dx, 9.4 + 3 * ((t % 800) / 800), 0.8, 1.1, `rgba(143,220,255,${(1 - (t % 800) / 800).toFixed(2)})`]] : []),
  },
  petit: {
    disparaitA: PARTI,
    allure: t => {
      const { p, haut, dx, s } = envol(t)

      return { yeux: t < ACCROCHE ? 1.35 : 1.1, rx: t < 1000 ? -1 : 0, ry: t < ACCROCHE ? -0.8 : 0.5 * Math.min(1, 4 * p), sourit: t > ACCROCHE + 100 && t < 3000, droit: suite(t, [1000, 0], [ACCROCHE, 3.4]), gauche: p > 0.15 ? 1.6 + 1.1 * onde(t, 420) : 0, dy: -haut, dx, large: s, haut: s, pattes: p > 0 ? (auPas(t / 2).map(v => 0.6 * v) as unknown as Allure['pattes']) : [0, 0, 0, 0] }
    },
    devant: (t, a) => joues(a, pendant(t, ACCROCHE, 99_999, 300)),
  },
  vole: (t, { vers, r }) => {
    const { haut, dx, s } = envol(t)
    // La patte levée du petit, où le fil arrive.
    const main = vers((7 * s + dx) * ECHELLE, 16 - (9.8 * s + haut) * ECHELLE)
    const vient = suite(t, [350, 0], [ACCROCHE, 1])
    const grandit = suite(t, [300, 0], [700, 1])
    const bx = 17.5 + (main.x - 17.5) * vient
    const by = 6.8 + (main.y - 6.8) * vient
    const g = grandit * s * (1 + (r - 1) * vient)

    return t > PARTI || g <= 0
      ? []
      : [[bx - 0.12, by - 4.2 * g, 0.28, 4.2 * g, '#cfd6e4'], ...coeur(bx - 3.1 * g + 0.25 * onde(t, 1300) * g, by - 10 * g, 6.2 * g, '#ff4f78'), [bx - 2.1 * g, by - 8.9 * g, 1 * g, 1.2 * g, '#ffc2d0']]
  },
  sons: [{ t: 300, son: 'savon' }, { t: ACCROCHE, son: 'point' }],
}

const EPINGLE = 1650
/** La médaille et son ruban. Dans la grille du petit. */
const medaille = (a: Allure, t: number, s = 1): Pixel[] => colle(a, grossir([[7.4, 8.9, 1.9, 2.4, '#4f6fe8'], [10.7, 8.9, 1.9, 2.4, '#e5484d'], [7.4, 10.8, 5.2, 4.6, '#e0a92a'], [6.9, 11.5, 6.2, 3.2, '#e0a92a'], [7.9, 11.3, 4.2, 3.6, '#ffd84d'], ...(t % 1300 < 300 ? etoile(12, 11.4, 3.6, BLANC) : [])], s, 10, 12))
const honneur: Scene = {
  cle: 'medaille',
  temperaments,
  vient: true,
  dureeMs: 4200,
  grand: {
    allure: t => ({ dx: suite(t, [850, 0], [1400, 3.4], [2000, 3.4], [2700, 0]), droit: suite(t, [750, 0], [1050, 1], [EPINGLE, -2.6], [1900, -2.6], [2300, 0]) + 1.7 * pendant(t, 2600, 3900, 180) * bond(t, 240), gauche: 1.7 * pendant(t, 2600, 3900, 180) * bond(t, 240), haut: 1 - 0.07 * pendant(t, 1350, 2000, 180), rx: 1.1 * pendant(t, 300, 4000, 250), ry: 0.9 * pendant(t, 1200, 2100, 200), sourit: t > 2100 && t < 4000 }),
    devant: (t, a) => {
      const { x, y } = mainDroite(a)

      return t < EPINGLE ? grossir([[x + 0.1, y - 1.6, 0.9, 1.5, '#4f6fe8'], [x + 1.6, y - 1.6, 0.9, 1.5, '#e5484d'], [x - 0.1, y - 0.3, 2.8, 2.6, '#ffd84d'], [x + 0.6, y + 0.3, 1.3, 1.3, '#fff3b0'], ...etoile(x + 2.4, y - 0.2, 1.8 * bond(t, 500), BLANC)], suite(t, [750, 0], [1000, 1]), x, y) : []
    },
  },
  petit: {
    allure: t => ({ rx: t < 2000 ? -1 : 0, ry: pendant(t, 1200, 2200, 150), yeux: 1.35, sourit: t > 2250, haut: 1 + 0.16 * pendant(t, EPINGLE + 100, 4000, 220), large: 1 + 0.05 * pendant(t, EPINGLE + 100, 4000, 220), gauche: -0.9 * pendant(t, EPINGLE, 4000, 200), droit: -0.9 * pendant(t, EPINGLE, 4000, 200) + 4 * pendant(t, 2500, 3500, 180), dy: t > 2450 && t < 3650 ? -1.4 * bond(t - 2450, 400) : 0 }),
    devant: (t, a, r) => (t >= EPINGLE ? [...joues(a, pendant(t, EPINGLE, 99_999, 250)), ...medaille(a, t, recu(t, EPINGLE, r))] : []),
    emporte: (t, a) => [...joues(a), ...medaille(a, t)],
  },
  entre: t => [0, 1, 2, 3, 4].flatMap(i => etoile(milieu(PRES) + 7 * Math.cos(2.4 * i), 10 - 3.5 * Math.abs(Math.sin(2.4 * i)), 2.3 * Math.sin(Math.PI * avance(t, EPINGLE + 60 + i * 170, EPINGLE + 560 + i * 170)), i % 2 === 0 ? '#fff3b0' : '#ffd84d')),
  sons: [{ t: EPINGLE, son: 'clic' }, { t: EPINGLE + 120, son: 'gagne' }],
}

const SOUFFLE = 2000
const ARRIVE = 2850
const bisou: Scene = {
  cle: 'bisou',
  temperaments,
  dureeMs: 4600,
  grand: {
    allure: t => {
      const pleure = pendant(t, 350, ARRIVE, 250)
      const ravi = pendant(t, ARRIVE, 4300, 200)

      return { yeux: 1 + 0.1 * pleure, rx: 0.9 * pendant(t, 100, 4300, 250), droit: pleure * (2.6 + 1.2 * onde(t, 360)) + 1.8 * ravi * bond(t, 260), gauche: -0.6 * pleure + 1.8 * ravi * bond(t, 260), haut: 1 + 0.04 * pleure * onde(t, 260), sourit: t > ARRIVE && t < 4300, dy: -1.5 * ravi * bond(t - ARRIVE, 360) }
    },
    devant: (t, a) => {
      const pleure = pendant(t, 400, ARRIVE, 200)
      const { x, y } = mainDroite(a)
      // Deux fontaines de larmes, une flaque, et un mouchoir à carreaux.
      const larmes =
        pleure > 0
          ? [0, 1, 2, 3, 4, 5, 6, 7].map((i): Pixel => {
              const p = ((t + i * 165) % 660) / 660
              const sens = i % 2 === 0 ? -1 : 1

              return [10 + a.dx + sens * (4 + 6.5 * p) - 0.4, 8 - 7 * p + 14.5 * p * p, 0.9 * pleure, 1.3 * pleure, '#8fdcff']
            })
          : []
      const flaque = suite(t, [500, 0], [2600, 1], [3100, 1], [4300, 0])
      const agite = 0.7 * onde(t, 360)
      const mouchoir: Pixel[] = [[x - 0.2, y - 3.6, 3.4, 3, BLANC], [x + 2.6 + agite, y - 3, 1.6, 2.4, BLANC], [x + 0.6, y - 3.6, 0.5, 3, '#ffb3c4'], [x - 0.2, y - 2.4, 3.4, 0.5, '#ffb3c4']]

      return [...(flaque > 0 ? ([[10 - 9 * flaque, 15.5, 18 * flaque, 0.6, 'rgba(143,220,255,0.75)'], [10 - 6 * flaque, 15.2, 12 * flaque, 0.4, 'rgba(200,240,255,0.75)']] as Pixel[]) : []), ...larmes, ...grossir(mouchoir, pendant(t, 350, ARRIVE + 100, 200), x, y)]
    },
  },
  petit: {
    allure: t => ({ rx: -1.2, yeux: 1.2, gauche: pendant(t, 400, 1500, 200) * (2.6 + 1.1 * onde(t, 340)) + suite(t, [1550, 0], [1750, -1.5], [SOUFFLE, 2.6], [2500, 2.2], [2900, 0]) + 2 * pendant(t, 3200, 4300, 200) * bond(t, 260), droit: 2 * pendant(t, 3200, 4300, 200) * bond(t, 260), haut: 1 + 0.08 * pendant(t, SOUFFLE, 2400, 100), sourit: t > SOUFFLE - 150, dy: t > 3200 && t < 4240 ? -1.8 * bond(t - 3200, 260) : 0 }),
    devant: (t, a) => joues(a, pendant(t, 1700, 4600, 250)),
  },
  vole: (t, { vers }) => {
    const p = avance(t, SOUFFLE, ARRIVE)
    const de = vers(-3, 11)
    const x = de.x + (11 - de.x) * p

    return [...(p > 0 && p < 1 ? coeur(x - 1.8, de.y + (6.5 - de.y) * p - 4.5 * Math.sin(p * Math.PI) + 0.5 * onde(t, 300), 2.2 + 1.8 * p, ROUGE) : []), ...envolee(t, 10, 5, ARRIVE, 4500, 5)]
  },
  sons: [{ t: 420, son: 'petit-vexe' }, { t: SOUFFLE, son: 'petit-pop' }, { t: ARRIVE, son: 'point' }],
}

export const SCENES_GENTIL: readonly Scene[] = [calin, gouter, ballonCoeur, honneur, bisou]
